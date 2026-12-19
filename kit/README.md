# Giao diện các mô-đun đã chuẩn bị

Node.js 24/26. Tất cả đường dẫn dưới đây tính từ gốc dự án. Tệp .cjs dùng CommonJS. Không cần chạy npm install. Giữ cấu hình CommonJS cho vendor/ocr và giữ nguyên các tệp WASM, traineddata và ttf khi đưa lên GitHub. Đọc mã trong kit nếu cần thay đổi, không quét các thư viện nén trong vendor để tiết kiệm ngữ cảnh.

```js
const { openDb } = require('./kit/sqlite.cjs');
const { readMeter } = require('./kit/ocr.cjs');
const { pdf } = require('./kit/pdf.cjs');
const { xlsx } = require('./kit/xlsx.cjs');
const { openBrowser } = require('./kit/browser.cjs');
```

- `openDb(duongDanTep)` trả kết nối SQLite đồng bộ đã bật khóa ngoại và chờ khóa 5 giây. Tạo thư mục dữ liệu trước. Dùng prepare, get, all, run với tham số. Không await giữa BEGIN và COMMIT trên cùng kết nối. Test dùng DB tạm riêng, đóng bằng close().
- `await readMeter(pngBuffer)` nhận Buffer ảnh PNG đã cắt sát **một dòng số**. File gốc trên giao diện có thể là JPG hoặc PNG, dùng canvas của trình duyệt đổi sang PNG, thu nhỏ, xoay nếu cần, chọn vùng, tăng tương phản. Dùng POST image/png, giới hạn body ngay khi đọc. Tối đa 3 MiB, 4096×2048 và 4 triệu pixel. Không đọc URL người dùng gửi. Worker chạy cục bộ, xử lý một ảnh mỗi lần, hạn 30 giây. Kết quả `{text, digits, confidence}` có digits dạng chuỗi giữ số 0 đầu, dấu chấm thập phân hoặc null nếu chưa rõ. Confidence là điểm OCR 0–100, không phải đảm bảo chính xác. Cần người dùng sửa và xác nhận, ghi DB ở bước riêng. Ba PNG trong vi-du là dữ liệu kiểm thử nhân tạo, không đại diện cho mọi đồng hồ thật.
- `pdf({title,subtitle,headers,rows,widths,footer})` trả về Buffer PDF A4. Tiêu đề, phụ đề và phần cuối là văn bản. Bảng 1–9 cột, widths là trọng số tùy chọn. Số định dạng vi-VN, tự ngắt trang, nhúng font tiếng Việt. Tránh hàng quá dài. Thêm dòng tổng vào rows hoặc footer. Phù hợp hóa đơn và báo cáo bảng. In qua trang có CSS @media print hoặc cửa sổ PDF.
- `xlsx({headers,rows})` trả Buffer XLSX một sheet, tối đa 26 cột, 100.000 dòng. Mỗi dòng là mảng cùng độ dài headers. Truyền số tiền kiểu number, mã phòng kiểu string. Tự đưa kỳ, bộ lọc, tổng cộng cần thiết vào bảng. Cột chuỗi không trở thành công thức.
- Với mọi tệp tải về, xác thực quyền cho từng đối tượng trước khi lấy dữ liệu. Dùng Content-Type application/pdf hoặc application/vnd.openxmlformats-officedocument.spreadsheetml.sheet và tên tệp an toàn. Không cho trình duyệt tự gửi số tiền vào file xuất.
- `const browser = await openBrowser()` mở Edge hoặc Chrome đã cài bằng Playwright Core, hỗ trợ biến NHATRO_BROWSER trỏ tới tệp chạy. Dùng try/finally và await browser.close(). Dùng browser.newContext riêng cho từng vai trò, không dùng hồ sơ cá nhân. Đây là tiện ích kiểm thử, không ảnh hưởng chạy web, OCR, PDF hay Excel nếu bị chặn. Nếu không mở được, ghi rõ lý do và chỉ đánh dấu các kiểm thử thực sự đã chạy.
- Xem kiem-tra.cjs để biết ví dụ đầy đủ. Các mô-đun này chưa có tuyến HTTP nghiệp vụ. Codex cần viết và kiểm thử đầy đủ kết nối giao diện, máy chủ và CSDL.
