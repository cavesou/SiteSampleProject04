<?php
// 送信先メールアドレス（受信したいアドレスに変更してください）
define('MAIL_TO', 'info@yourdomain.com');

// 許可オリジン（本番ドメインに変更してください）
// 例: 'https://www.yourdomain.com'
define('ALLOW_ORIGIN', '*');

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: ' . ALLOW_ORIGIN);

// POSTリクエスト以外は拒否
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
    exit;
}

// 入力値のサニタイズ
function clean(string $value): string {
    return htmlspecialchars(strip_tags(trim($value)), ENT_QUOTES, 'UTF-8');
}

$company = clean($_POST['company'] ?? '');
$name    = clean($_POST['name']    ?? '');
$email   = clean($_POST['email']   ?? '');
$service = clean($_POST['service'] ?? '');
$message = clean($_POST['message'] ?? '');

// 必須項目チェック
if ($company === '' || $name === '' || $email === '' || $message === '') {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => '必須項目が入力されていません。']);
    exit;
}

// メールアドレス形式チェック
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'メールアドレスの形式が正しくありません。']);
    exit;
}

// ヘッダーインジェクション対策
if (preg_match('/[\r\n]/', $name) || preg_match('/[\r\n]/', $email)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => '不正な入力が含まれています。']);
    exit;
}

// メール本文
$subject = '【お問い合わせ】' . $company . ' ' . $name . '様';

$body  = "以下の内容でお問い合わせを受け付けました。\n";
$body .= str_repeat('-', 40) . "\n";
$body .= "会社名　　：{$company}\n";
$body .= "お名前　　：{$name}\n";
$body .= "メール　　：{$email}\n";
$body .= "サービス　：{$service}\n";
$body .= str_repeat('-', 40) . "\n";
$body .= "お問い合わせ内容：\n{$message}\n";
$body .= str_repeat('-', 40) . "\n";

// メールヘッダー
$headers  = 'From: noreply@' . $_SERVER['HTTP_HOST'] . "\r\n";
$headers .= 'Reply-To: ' . $email . "\r\n";
$headers .= 'X-Mailer: PHP/' . phpversion();

// 送信（mb_send_mail で文字化け防止）
mb_language('japanese');
mb_internal_encoding('UTF-8');

$result = mb_send_mail(MAIL_TO, $subject, $body, $headers);

if ($result) {
    // 自動返信メール（送信者へ）
    $reply_subject = '【TGD WEB Design】お問い合わせを受け付けました';
    $reply_body  = $name . " 様\n\n";
    $reply_body .= "お問い合わせいただきありがとうございます。\n";
    $reply_body .= "内容を確認の上、担当者よりご連絡いたします。\n\n";
    $reply_body .= "■ お問い合わせ内容\n";
    $reply_body .= str_repeat('-', 40) . "\n";
    $reply_body .= $message . "\n";
    $reply_body .= str_repeat('-', 40) . "\n\n";
    $reply_body .= "─────────────────────────\n";
    $reply_body .= "TGD WEB Design\n";
    $reply_body .= "〒441-8083 愛知県豊橋市東脇４丁目8-16\n";
    $reply_body .= "TEL: 0532-32-5533\n";
    $reply_body .= "─────────────────────────\n";

    $reply_headers  = 'From: TGD WEB Design <noreply@' . $_SERVER['HTTP_HOST'] . ">\r\n";
    $reply_headers .= 'X-Mailer: PHP/' . phpversion();

    mb_send_mail($email, $reply_subject, $reply_body, $reply_headers);

    echo json_encode(['success' => true, 'message' => '送信が完了しました。']);
} else {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => '送信に失敗しました。時間をおいて再度お試しください。']);
}
