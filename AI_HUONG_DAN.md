# Nhà Mình AI — bản nâng cấp cơ bản

Bản vá dành cho đúng cấu trúc mã nguồn NhaTro.zip được gửi. Không có DB, tài khoản, mật khẩu, node_modules hoặc model trong ZIP này.

## Cài đặt

1. Dừng app. Sao lưu toàn bộ thư mục NhaTro (kể cả .local) vào thư mục riêng.
2. Kiểm tra `node -v` (Node 24 hoặc 26), `ollama list`, `Invoke-RestMethod http://127.0.0.1:11434/api/tags`. Model mặc định `qwen3.5:4b`.
3. Giải nén ZIP này vào thư mục tạm. Chép các file theo đúng đường dẫn tương đối: server/local-ai.cjs, public/floating-ai.js, public/floating-ai.css và test/local-ai.test.cjs là file mới. server/router.cjs, public/main.js, public/index.html là file thay thế dựa trên bản ZIP gốc. Nếu đã tự sửa ba file đó sau khi gửi ZIP, hãy áp dụng thay đổi nhỏ theo hướng dẫn trong cuộc trò chuyện thay vì ghi đè.
4. Trong VS Code mở thư mục NhaTro, chạy `node --test` rồi `node app.cjs`. Không seed lại nếu đã có DB.
5. Mở http://127.0.0.1:3000 và nhấn Ctrl+F5. Bấm nút AI ở góc dưới phải.
6. Chọn AI phổ thông để trò chuyện với model; chọn Tra cứu nhà trọ để dùng A01; đăng nhập chủ nhà để có thêm chế độ Trợ lý chủ nhà dùng A05.
7. Hỏi "Tên tôi là An", sau đó "Tên tôi là gì?". Hỏi "MVC là gì?". Kiểm tra Dừng, +, thu nhỏ, Sao chép và giao diện điện thoại. Dừng Ollama rồi kiểm tra hai chế độ tra cứu vẫn chạy.

## Cấu hình tùy chọn

Trong PowerShell, trước khi chạy app:

```powershell
$env:AI_MODEL='qwen3.5:4b'
$env:OLLAMA_URL='http://127.0.0.1:11434'
node app.cjs
```

Không cần đặt biến nếu dùng mặc định. Không mở cổng Ollama ra mạng công cộng.

## Phạm vi

AI phổ thông dùng mô hình thật, stream nội dung, context tối đa 4096 token, lịch sử gần đây được gửi từ trình duyệt. Chỉ lưu trong bộ nhớ của trang và xóa khi đổi phiên tài khoản. Các chế độ tra cứu sử dụng API cũ và không tự động chuyển chế độ, không gửi dữ liệu nghiệp vụ sang Ollama. Chưa có tool calling, lịch sử lâu dài, Markdown renderer hoặc dự báo mới. Khi AI offline, người dùng chọn chế độ tra cứu để tiếp tục. AI không có Internet, không được phép thực thi SQL.

## Kết quả kiểm thử

Đã chạy trên bản sao mã nguồn với Node 22.16.0, --experimental-sqlite: 24/24 test pass, gồm 23 test cũ và 1 test tích hợp AI dùng Ollama mô phỏng (CSRF, stream UTF-8, hội thoại, kiểm tra trạng thái, lỗi kết nối, quyền khách). Chưa xác minh suy luận của model thật. Kiểm thử trình duyệt bị chặn bởi chính sách môi trường kiểm tra (ERR_BLOCKED_BY_ADMINISTRATOR); cần kiểm tra giao diện trực tiếp trên Windows.
