# Thành phần dùng lại để chạy ngoại tuyến

Các thư viện và dữ liệu sau đi kèm giấy phép. Giữ nguyên các thư mục giấy phép khi sao chép dự án. Mã điều phối trong kit được viết cho bộ chuẩn bị này.

- [tesseract.js-core 7.0.0](https://github.com/naptha/tesseract.js-core) dùng bản LSTM không yêu cầu SIMD. Hai tệp JS và WASM gốc nằm trong ocr. Giấy phép Apache 2.0 tại licenses/tesseract-core-LICENSE.txt.
- [Tesseract tessdata_fast](https://github.com/tesseract-ocr/tessdata_fast) cung cấp eng.traineddata từ gói Debian tesseract-ocr-eng. Chỉ dùng để đọc chữ số và dấu thập phân. Xem licenses/tessdata-LICENSE.txt và licenses/Apache-2.0.txt.
- [DejaVu Sans](https://dejavu-fonts.github.io/) là phông TrueType gốc. widths.json chứa bảng chỉ số glyph và bề rộng tính từ các bảng cmap, hmtx của phông này với đơn vị 1/1000 em. Xem licenses/dejavu-LICENSE.txt.
- [Playwright Core 1.62.1](https://github.com/microsoft/playwright) chỉ kèm các tệp chạy API CommonJS phục vụ kiểm thử Chromium cục bộ, không gồm trình duyệt, công cụ dòng lệnh, bộ cài hoặc trình xem trace. Xem LICENSE, NOTICE, ThirdPartyNotices.txt và các tệp .LICENSE trong playwright-core. Không dùng lệnh cài trình duyệt.

Các tệp trong vendor là thành phần của máy chủ và công cụ kiểm thử. Không đưa cả thư mục này ra đường dẫn web công khai.
