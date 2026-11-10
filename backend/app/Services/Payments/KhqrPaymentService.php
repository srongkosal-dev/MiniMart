<?php

namespace App\Services\Payments;

use App\Models\Payment;
use App\Models\Sale;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Symfony\Component\HttpKernel\Exception\HttpException;

class KhqrPaymentService
{
    public function isConfigured(): bool
    {
        return filled(config('bakong.account_id')) && filled(config('bakong.api_token'));
    }

    public function ensureConfigured(): void
    {
        if (! $this->isConfigured()) {
            throw new HttpException(503, 'KHQR is not configured. Set BAKONG_ACCOUNT_ID and BAKONG_API_TOKEN in backend/.env.');
        }

        $baseUrl = (string) config('bakong.base_url');
        $host = strtolower((string) parse_url($baseUrl, PHP_URL_HOST));
        $isBakongHost = $host === 'nbc.gov.kh'
            || $host === 'nbc.org.kh'
            || str_ends_with($host, '.nbc.gov.kh')
            || str_ends_with($host, '.nbc.org.kh');

        if (! str_starts_with($baseUrl, 'https://') || ! $isBakongHost) {
            throw new HttpException(503, 'BAKONG_API_BASE_URL must use an official HTTPS Bakong/NBC API host.');
        }

        $expiration = (int) config('bakong.expiration_seconds', 300);
        if ($expiration < 60 || $expiration > 600) {
            throw new HttpException(503, 'BAKONG_QR_EXPIRATION_SECONDS must be between 60 and 600.');
        }

        $merchantId = config('bakong.merchant_id');
        $acquiringBank = config('bakong.acquiring_bank');
        if (filled($merchantId) !== filled($acquiringBank)) {
            throw new HttpException(503, 'Set both BAKONG_MERCHANT_ID and BAKONG_ACQUIRING_BANK for a corporate merchant KHQR account.');
        }
    }

    /** @return array{payload: string, md5: string, expires_at: \Illuminate\Support\Carbon} */
    public function createDynamicQr(Sale $sale, Payment $payment): array
    {
        $this->ensureConfigured();

        $amount = (float) $payment->amount;
        if ($amount <= 0) {
            throw new HttpException(422, 'The KHQR payment amount must be greater than zero.');
        }

        if ($payment->currency === 'KHR' && abs($amount - round($amount)) > 0.00001) {
            throw new HttpException(422, 'KHR KHQR amounts must be whole riel. Adjust the total before creating the QR.');
        }

        $accountId = trim((string) config('bakong.account_id'));
        $merchantName = $this->textField((string) config('bakong.merchant_name'), 25, 'BAKONG_MERCHANT_NAME');
        $merchantCity = $this->textField((string) config('bakong.merchant_city'), 15, 'BAKONG_MERCHANT_CITY');
        $mcc = preg_replace('/\D/', '', (string) config('bakong.merchant_category_code'));
        if (strlen($accountId) > 32 || $accountId === '') {
            throw new HttpException(503, 'BAKONG_ACCOUNT_ID must contain 1 to 32 characters.');
        }
        if (strlen($mcc) !== 4) {
            throw new HttpException(503, 'BAKONG_MCC must contain four digits.');
        }

        $merchantType = filled(config('bakong.merchant_id')) ? '30' : '29';
        $merchantAccount = $this->field('00', $accountId);
        if ($merchantType === '30') {
            $merchantAccount .= $this->field('01', $this->textField((string) config('bakong.merchant_id'), 32, 'BAKONG_MERCHANT_ID'));
            $merchantAccount .= $this->field('02', $this->textField((string) config('bakong.acquiring_bank'), 32, 'BAKONG_ACQUIRING_BANK'));
        }

        $billNumber = $this->billNumber($sale, $payment);
        $currencyCode = $payment->currency === 'KHR' ? '116' : '840';
        $amountText = $payment->currency === 'KHR'
            ? number_format($amount, 0, '.', '')
            : number_format($amount, 2, '.', '');

        $payload = $this->field('00', '01')
            .$this->field('01', '12')
            .$this->field($merchantType, $merchantAccount)
            .$this->field('52', $mcc)
            .$this->field('53', $currencyCode)
            .$this->field('54', $amountText)
            .$this->field('58', 'KH')
            .$this->field('59', $merchantName)
            .$this->field('60', $merchantCity)
            .$this->field('62', $this->field('01', $billNumber))
            .$this->field('99', (string) (int) floor(microtime(true) * 1000));

        $payload .= '6304';
        $payload .= strtoupper(str_pad(dechex($this->crc16($payload)), 4, '0', STR_PAD_LEFT));

        return [
            'payload' => $payload,
            'md5' => md5($payload),
            'expires_at' => now()->addSeconds((int) config('bakong.expiration_seconds', 300)),
        ];
    }

    /** @return array{result: 'paid'|'failed'|'pending', data: ?array} */
    public function checkTransaction(Payment $payment): array
    {
        $this->ensureConfigured();
        $md5 = (string) $payment->transaction_reference;
        if (! preg_match('/^[a-f0-9]{32}$/i', $md5)) {
            throw new HttpException(422, 'This payment does not have a valid Bakong QR reference.');
        }

        try {
            $response = Http::acceptJson()
                ->asJson()
                ->withToken((string) config('bakong.api_token'))
                ->timeout(8)
                ->post(rtrim((string) config('bakong.base_url'), '/').'/v1/check_transaction_by_md5', ['md5' => $md5]);
        } catch (ConnectionException) {
            throw new HttpException(502, 'Bakong could not be reached. The payment remains pending; check again shortly.');
        }

        if (! $response->successful()) {
            throw new HttpException(502, 'Bakong could not verify this payment. The payment remains pending.');
        }

        $body = $response->json();
        if (! is_array($body)) {
            throw new HttpException(502, 'Bakong returned an invalid verification response.');
        }

        if ((int) ($body['responseCode'] ?? -1) === 0 && is_array($body['data'] ?? null)) {
            return ['result' => 'paid', 'data' => $body['data']];
        }

        if ((int) ($body['errorCode'] ?? -1) === 3) {
            return ['result' => 'failed', 'data' => null];
        }

        if ((int) ($body['errorCode'] ?? -1) === 1) {
            return ['result' => 'pending', 'data' => null];
        }

        throw new HttpException(502, 'Bakong did not return a verifiable payment status. The payment remains pending.');
    }

    public function transactionMatches(Payment $payment, array $transaction): bool
    {
        $hash = $transaction['hash'] ?? null;
        $account = $transaction['toAccountId'] ?? null;
        $currency = strtoupper((string) ($transaction['currency'] ?? ''));
        $amount = $transaction['amount'] ?? null;
        $receivedAmount = is_numeric($amount) ? (float) $amount : null;
        $expectedAmount = (float) $payment->amount;

        if (! is_string($hash) || ! preg_match('/^[a-f0-9]{64}$/i', $hash)) {
            return false;
        }

        return is_string($account)
            && hash_equals(strtolower(trim((string) config('bakong.account_id'))), strtolower(trim($account)))
            && $currency === $payment->currency
            && $receivedAmount !== null
            && abs($receivedAmount - $expectedAmount) < 0.00000001;
    }

    private function billNumber(Sale $sale, Payment $payment): string
    {
        return substr($sale->invoice_number, 0, 17).'-'.base_convert((string) $payment->payment_id, 10, 36);
    }

    private function textField(string $value, int $maxBytes, string $setting): string
    {
        $value = trim($value);
        if ($value === '' || strlen($value) > $maxBytes) {
            throw new HttpException(503, "{$setting} must contain 1 to {$maxBytes} bytes.");
        }

        return $value;
    }

    private function field(string $id, string $value): string
    {
        $length = strlen($value);
        if ($length > 99) {
            throw new HttpException(422, 'A KHQR field exceeds the supported length.');
        }

        return $id.str_pad((string) $length, 2, '0', STR_PAD_LEFT).$value;
    }

    private function crc16(string $value): int
    {
        $crc = 0xFFFF;
        for ($index = 0, $length = strlen($value); $index < $length; $index++) {
            $crc ^= ord($value[$index]) << 8;
            for ($bit = 0; $bit < 8; $bit++) {
                $crc = ($crc & 0x8000) !== 0 ? (($crc << 1) ^ 0x1021) : ($crc << 1);
                $crc &= 0xFFFF;
            }
        }

        return $crc;
    }
}
