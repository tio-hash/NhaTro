# Chạy bước chuẩn bị trên Windows rồi giao bài cho Codex

**Trước tiên hãy giải nén toàn bộ ZIP.** Mở thư mục NhaTro có tệp kiem-tra.cjs trong VS Code. Bộ này gồm đề, prompt, bảng kiểm và mã hỗ trợ chạy ngoại tuyến. Codex sẽ viết ứng dụng trong chính thư mục này sau khi máy bạn kiểm tra đạt. Không giải nén đè lên dự án đang làm.

## 1. Kiểm tra máy

Nếu đang dùng máy Windows 11 từng làm FinTrack, hãy tận dụng Node.js và Git đã có. Bấm Win + R, gõ cmd rồi Enter. Chạy từng dòng.

```bat
node -v
where.exe node
git --version
```

- Nếu hiện Node.js v24.x hoặc v26.x và Git có số phiên bản thì bỏ qua phần cài đặt tương ứng. Phiên bản Node 26 đã cài bằng ZIP vẫn dùng được nếu lệnh node chạy đúng. Không cần npm hoặc npx, cũng không cần thay đổi Execution Policy.
- Mở Edge hoặc Chrome để dùng website. Kiểm tra VS Code mở được, vào Extensions bằng Ctrl + Shift + X, tìm Codex của OpenAI, cài hoặc bật nếu thiếu rồi đăng nhập. Mở biểu tượng Codex ở thanh bên. Khi chọn mô hình, dùng GPT Astra 6.3 nếu có trong danh sách của bạn.
- Không cần cài SQL Server, XAMPP, Python, Docker, Ollama, Tesseract riêng hay lập tài khoản dịch vụ AI cho website. SQLite có trong Node đã chọn. Gói này không kèm bộ cài Node.js, VS Code, trình duyệt hoặc Git.

### Chỉ cài phần còn thiếu khi có mạng

1. **Node.js** — vào [nodejs.org/en/download](https://nodejs.org/en/download), chọn bản LTS 26 hoặc 24, Windows x64 cho laptop Intel/AMD 64-bit. Nếu được phép cài, chọn Windows Installer (.msi) và giữ tùy chọn thêm vào PATH. Không cần bộ công cụ biên dịch native. Mở lại VS Code và CMD.
2. **Nếu đã có Node dạng ZIP nhưng Windows chưa nhận lệnh** — tìm thư mục trực tiếp chứa node.exe. Tìm “Edit environment variables for your account” trong Start, mở Path của tài khoản, chọn Edit → New, dán đường dẫn thư mục đó rồi nhấn OK. Giữ nguyên các mục khác. Đóng mọi cửa sổ VS Code, mở lại, chạy where.exe node và node -v. Nếu dùng máy trường không có quyền cài đặt, sử dụng bản ZIP chính thức trong thư mục cá nhân khi nội quy máy cho phép. Không cần thay đổi PATH hệ thống.
3. **Git** — tải [Git for Windows](https://git-scm.com/install/windows), chọn x64 Setup hoặc bản Portable phù hợp. Mở lại CMD và chạy git --version. Git phục vụ quản lý nguồn và đưa lên GitHub sau. Nếu chưa có Git, vẫn chuẩn bị và viết ứng dụng được.
4. **VS Code** — nếu cần tải [bản Windows x64 User Installer](https://code.visualstudio.com/download). Xem [hướng dẫn Codex trong IDE](https://developers.openai.com/codex/ide/). Với trường hợp này hãy làm trong thư mục local, không cần tạo một tác vụ cloud. Kiểm tra đã đăng nhập trước khi bắt đầu ở trường.

## 2. Chạy kiểm tra trước khi mở tác vụ Codex

1. Chuột phải tệp ZIP → Extract All. Ví dụ chọn D:\DoAn hoặc Documents. Sau giải nén, đường dẫn có thể là D:\DoAn\NhaTro. Không chạy trực tiếp trong ZIP. Dùng thư mục riêng có quyền ghi.
2. VS Code → File → Open Folder → chọn NhaTro. Kiểm tra trong Explorer thấy DE_BAI.md, PROMPT_CODEX.md, NGHIEM_THU.md, kiem-tra.cjs, kit, vi-du, vendor. Không cần tải lại Word hoặc dán cả đề vào chat.
3. Chọn Terminal → New Terminal. Nếu muốn dùng CMD, mở mũi tên cạnh dấu + rồi chọn Command Prompt. Từ thư mục gốc chạy lệnh sau. Lệnh node này cũng chạy được trong PowerShell.

```bat
node kiem-tra.cjs
```

Nếu ở CMD bên ngoài VS Code thì đổi ổ và thư mục cùng lúc bằng `cd /d D:\DoAn\NhaTro` theo đường dẫn thực tế trước khi chạy lệnh.

| Kết quả | Việc tiếp theo |
| --- | --- |
| SAN SANG | Qua bước 3. Chương trình đã kiểm tra Node, SQLite, máy chủ cục bộ, đọc số từ 3 ảnh và tạo tệp PDF, XLSX mẫu. |
| LUU Y và sau đó SAN SANG | Có thể bắt đầu. Nếu thiếu Git thì bổ sung trước lúc đưa lên GitHub. Nếu máy chặn mở trình duyệt tự động, dùng trình duyệt thủ công và ghi rõ phần E2E chưa kiểm. |
| CHUA SAN SANG hoặc lỗi đỏ | Xử lý theo bảng cuối trang, chạy lại trước khi giao bài. |

Muốn kiểm tra ngay khả năng làm việc khi mạng yếu, tắt Wi-Fi tạm thời, chạy lại lệnh và mở các tệp trong .local/kiem-tra/mau-.../ vừa được tạo. Hóa đơn thử có tổng 3.465.000 đ, đã thu 2.000.000 đ, còn thiếu 1.465.000 đ. Có thể mở PDF bằng Edge. Chỉ cần Excel hoặc trình đọc XLSX nếu muốn tự xem bảng tính. Bật mạng lại để dùng Codex.

## 3. Giao bài khi thấy SAN SANG

Giữ cửa sổ VS Code mở đúng thư mục. Mở chat Codex trong IDE, chọn làm việc local và mô hình bạn sử dụng. Cho phép đọc, ghi trong dự án và thực hiện lệnh kiểm thử cần thiết. Gửi nguyên đoạn sau một lần. Bản ngắn cũng có trong huong-dan/GUI_CODEX.txt.

```text
Hãy đọc và thực hiện toàn bộ PROMPT_CODEX.md trong thư mục đang mở. Đọc cả DE_BAI.md, NGHIEM_THU.md, kit/README.md và TIEN_DO.md nếu có. Chạy node kiem-tra.cjs trước. Khi có SAN SANG, triển khai ngay toàn bộ website từ cơ bản đến nâng cao và 5 chức năng AI, chạy kiểm thử, sửa lỗi, viết tài liệu và cập nhật tiến độ sau từng luồng. Không dừng ở kế hoạch. Dùng các thành phần offline có sẵn, không tải thêm thư viện. Không tự công bố lên GitHub. Báo chính xác phần đã chạy và phần còn chờ.
```

Prompt dài nằm trong dự án để khi Wi-Fi bị ngắt bạn có thể nối lại bằng một câu ngắn. Tuy nhiên, Codex dùng mô hình trực tuyến vẫn cần mạng để nhận lệnh và tiếp tục sinh mã. Không có bảo đảm dự án lớn sẽ xong trong một lượt. Gửi lệnh tiếp tục khi tác vụ đã dừng, tránh chạy song song hai tác vụ cùng sửa dự án.

## 4. Nếu mất Wi-Fi hoặc Codex dừng giữa chừng

Giữ nguyên thư mục và thay đổi hiện tại. Khi có mạng, mở lại đúng thư mục rồi gửi đoạn này trong cuộc trò chuyện đang làm hoặc một cuộc mới.

```text
Tiếp tục dự án từ TIEN_DO.md và mã hiện có. Đọc PROMPT_CODEX.md, DE_BAI.md, NGHIEM_THU.md và docs/DOI_CHIEU.md nếu có. Chạy lại kiểm tra môi trường và các test liên quan. Đối chiếu việc đã làm rồi hoàn thành phần còn thiếu, kể cả chức năng nâng cao, AI và tài liệu. Không làm lại từ đầu, không xóa hoặc nạp đè dữ liệu, không tải lại thư viện.
```

Sau khi Codex báo đã xong, có thể gửi thêm yêu cầu kiểm tra độc lập trong huong-dan/KIEM_LAI.txt. Đây là bước rà soát, không cần gửi lại toàn bộ đề.

## 5. Khi Codex đã tạo website

**Các lệnh dưới đây dành cho sản phẩm sau khi viết xong.** Đọc README.md do Codex tạo. Từ thư mục dự án, khởi tạo lần đầu bằng `node scripts/seed.cjs`, chạy test với `node --test` và `node scripts/e2e.cjs`, sau đó mở web bằng `node app.cjs`. Nếu đang chạy server, tránh khởi động bản thứ hai trên cùng cổng.

- Mở [http://127.0.0.1:3000](http://127.0.0.1:3000) trên máy đang chạy, xem tài khoản demo theo README. Giữ terminal đang chạy máy chủ. Ctrl + C để dừng. Lần sau chỉ cần bật lại máy chủ. Không chạy lại seed để xử lý lỗi đăng nhập.
- Thử trình diễn khi tắt mạng bằng cửa sổ thường cho chủ và cửa sổ riêng tư cho người thuê. Gửi thông báo, thử OCR từ vi-du, nhập chỉ số, kiểm tra hóa đơn, thanh toán một phần, xác nhận, xem nợ, tải báo cáo, hỏi trợ lý đủ Q1–Q4. Tắt mạng vẫn phải truy cập được localhost. Địa chỉ 127.0.0.1 chỉ dùng trên cùng máy. Có thể thử kích thước điện thoại bằng F12 rồi Ctrl + Shift + M.
- Khôi phục mật khẩu demo dùng thư được tạo trong .local/outbox/ trên chính máy. Thanh toán là ghi nhận và đối soát thủ công trong DB, không có tiền thật được chuyển. Phần trợ lý dùng mô hình và dữ liệu cục bộ, không cần trả phí API.
- Khi đã kiểm thử, sao lưu dự án và DB theo README. Kết nối Internet để hoàn thành phần GitHub. Kiểm tra danh sách tệp, giữ nguyên .gitignore, loại DB, tài khoản, token, thư đặt lại, ảnh riêng và dữ liệu thật. Tạo repo riêng của đồ án, kiểm tra quyền truy cập cho giảng viên và thử chạy từ một bản tải sạch. Đề không nêu yêu cầu triển khai lên Vercel hay một tên miền công khai.

## 6. Xử lý lỗi nhanh

| Hiện tượng | Cách xử lý |
| --- | --- |
| node is not recognized | Xem bước 1. Nếu có nhiều bản Node, kiểm tra đường dẫn đầu tiên từ where.exe node. |
| Cannot find module ...kiem-tra.cjs | Chọn thư mục trực tiếp chứa tệp. Gõ dir trong CMD để xem. |
| Thiếu .wasm, traineddata, font, kit hoặc vendor | Giải nén đầy đủ ZIP vào thư mục mới, giữ nguyên cấu trúc. Sao lưu mã đã làm trước khi phục hồi tệp thiếu. Không chạy npm install. |
| EPERM hoặc EACCES | Dùng thư mục cá nhân có quyền ghi. Không cần vô hiệu hóa bảo vệ của Windows. |
| Cảnh báo không mở Edge/Chrome | Mở trình duyệt thủ công. Nếu cài khác đường dẫn mặc định, ở CMD dùng `set "NHATRO_BROWSER=C:\Program Files\Google\Chrome\Application\chrome.exe"` với đường dẫn thật, rồi chạy lại trong cùng terminal. |
| node:sqlite in cảnh báo nhưng cuối cùng SAN SANG | Kiểm tra SQLite đã có dòng OK. Có thể tiếp tục. |
| Website báo EADDRINUSE sau khi làm bài | Kiểm tra cửa sổ server mở sẵn. Nếu cần cổng khác chạy `set "PORT=3100"` rồi `node app.cjs` trong cùng CMD, mở cổng 3100. |
| Codex báo lỗi kết nối | Giữ nguyên mã, kiểm tra kết nối mạng và đăng nhập, chờ tác vụ cũ dừng rồi dùng lệnh ở bước 4. Không cần giải nén lại dự án. |
