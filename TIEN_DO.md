# Nhật ký triển khai và nối lại

Đọc PROMPT_CODEX.md, NGHIEM_THU.md và docs/DOI_CHIEU.md, kiểm tra các tệp đã có, chạy node kiem-tra.cjs và node --test. Không xóa .local hoặc nạp lại dữ liệu đang dùng.

## Kế hoạch theo luồng

1. Tạo migration, kho truy vấn có phạm vi, HTTP, phiên, đặt lại mật khẩu, quản trị. Kết nối giao diện khu, tòa, tầng, phòng và hồ sơ. Thử chéo hai chủ và hai khách.
2. Hợp đồng, cọc, tài sản, giá theo kỳ, điện nước, hóa đơn, thanh toán và sổ tiền. Kiểm phép tính 3.465.000 đ, rollback, PDF.
3. Sự cố, thông báo SSE, tác vụ định kỳ, tin đăng, hẹn xem, sơ đồ, thống kê và xuất báo cáo. Kiểm tra lại phạm vi và thời gian.
4. Làm lần lượt hỏi đáp, OCR, bất thường, dự báo, trợ lý. Kiểm riêng từng thuật toán và giao diện.
5. Seed 19 kỳ trên bản sạch, thử chạy lặp. Chạy bộ test và trình duyệt ngoại tuyến, kiểm chứng tệp, ảnh và sửa lỗi.
6. Đối chiếu 38 mã, ERD, báo cáo, hướng dẫn, diễn tập khởi động. Đã công bố tại [tio-hash/NhaTro](https://github.com/tio-hash/NhaTro).

## Kết quả

- Đã đọc 5 tài liệu và kiểm tra cấu trúc. Không có .git hay ứng dụng cũ. node kiem-tra.cjs trả 0, SAN SANG với Node 26.15, SQLite, HTTP, PDF, XLSX, OCR 3/3 và trình duyệt 159. Đang thiết kế schema và quyền.

- server/001.sql, db, model, auth, property, router và app.cjs đã tạo. node -e mở DB bộ nhớ, user_version 1, foreign_key_check rỗng. Đang nối public với API, tiếp theo thử chéo quyền.

- C01–04 có giao diện public/main.js, ui.css và API. node --test test/access.test.cjs đạt 2/2 với DB tạm, 2 chủ, 2 người thuê, lời mời, CSRF, reset và thu hồi. Giao diện chưa kiểm trên trình duyệt. Tiếp theo C05–10 và C14.

- server/rental.cjs, report.cjs, features.cjs và test/money.test.cjs. node --test test/money.test.cjs đạt 1/1, hóa đơn 3.465.000 đ, nợ 1.465.000 rồi 0, lợi nhuận 1.600.000 rồi 3.065.000, hoàn cọc tách riêng. API PDF đã kiểm chữ ký và quyền. Đang nối giao diện.

- public/views.js và community.js nối nghiệp vụ, sơ đồ và dashboard. server/community.cjs xử lý N02–04, C11–12. node --test test/community.test.cjs đạt 3/3, thử lịch cạnh tranh, cảnh báo, sự cố, đọc số và chữ trong PDF/XLSX. node scripts/seed.cjs chạy 2 lần, lần hai giữ nguyên. Chờ kiểm SSE và responsive bằng trình duyệt. Tiếp theo AI.

- A01 server/search.cjs, public/ai.js. node --test test/search.test.cjs đạt 1/1. scripts/e2e.cjs lần đầu lỗi 401 do thiếu community.js trong danh sách công khai, đã bổ sung và chạy lại đạt A01, N01. Có ảnh docs/anh. Tiếp theo A02.

- A02 public/ai.js và router OCR. node scripts/e2e.cjs qua 2 PNG điện/nước đã đổi tên, ảnh hỏng, kéo khoanh, sửa số, DB không tự ghi. Chỉ có PNG nhân tạo. Tiếp theo A03.

- A03 server/analytics.cjs, public/ai.js. node --test test/analytics.test.cjs qua biên 30%, thiếu và 0, đổi đồng hồ. node scripts/e2e.cjs qua màn chủ nhà. Tiếp theo A04.

- A04 node scripts/e2e.cjs qua 6 cột dự báo, node --test test/analytics.test.cjs đạt 2/2. Đã tính độc lập lại ví dụ hồi quy, tháng 8 là 96,19 trước khi chạm trần 100 ở tháng 9, sửa kỳ vọng test. Tiếp A05.

- A05 server/assistant.cjs và public/ai.js. node --test test/assistant.test.cjs qua 4 câu nguyên văn, 8 biến thể, SQL độc lập và đổi dữ liệu. Tiếp theo mở rộng E2E đa phiên, giao diện nhỏ và xuất tệp.

- node scripts/e2e.cjs đạt A01–05, Q1–4, tải PDF hóa đơn và biên nhận, so sánh dashboard với PDF/XLSX và DB, 3 phiên SSE có ngắt nối, 18 màn chủ ở 360/390/768/1366, không lỗi console hay kết nối ngoài. Đang chỉnh bảng nhỏ và nhãn tháng.

- Đã đổi giao diện điện thoại thành thẻ có nhãn, thêm biểu tượng SVG, chọn kỳ tiếng Việt. Chạy lại node scripts/e2e.cjs đạt, kiểm tra trực quan ảnh nguoi-thue.png. Tiếp theo kiểm bổ sung giao dịch, quyền và làm tài liệu.

- test/edges.test.cjs qua 2/2 gồm đổi người, thanh lý, gia hạn, thay đồng hồ và khóa tài khoản. Sau khi ẩn mã thanh toán khỏi phản hồi người thuê, node --test báo 11/12, lỗi kiểm tra gửi lặp. Đã kiểm tra yêu cầu chờ trực tiếp bằng SQL, chạy lại test/money.test.cjs đạt. Đã thêm liên kết đặt lại qua phần sau dấu #. Tiếp theo ERD và toàn bộ test.

- scripts/erd.cjs sinh docs/ERD.md và ERD.html từ 28 bảng, 32 FK. Đã mở rộng node scripts/e2e.cjs và chạy thành công toàn chuỗi C03–09 bằng biểu mẫu với dữ liệu tạm. Tiếp theo chuẩn hóa mã và tài liệu, chạy lại từ bản sạch.

- Kiểm tra SQLite local trả integrity_check ok, không lỗi FK. Đã so sánh MAE trên 18 kỳ và cập nhật A04 chọn phương pháp sai số thấp hơn riêng từng chuỗi. Chạy node --test test/analytics.test.cjs đạt 2/2. Đang viết tài liệu.

- README.md, chay.cmd, docs/PHAN_TICH.md, AI.md và DEMO.md đã viết. Định dạng mã ứng dụng bằng Prettier có sẵn trong VS Code, không tải gì. node --test đạt 12/12, 0 lỗi, 0 bỏ qua. Tiếp theo đối chiếu 38 mã và diễn tập bản sạch.

- Hoàn tất docs/DOI_CHIEU.md (38 dòng), BAO_CAO, THUYET_TRINH, VAN_DAP. Đã chạy lại node scripts/erd.cjs và node scripts/e2e.cjs sau định dạng, thành công. Mở rộng .gitignore. Tiếp theo kiểm bản đóng gói không có bí mật, chạy lại và xác minh URL.

- Đã đóng gói .local/NhaMinh-ma-nguon.zip bằng danh sách cho phép, không kèm .local, DB hay tài khoản. Giải nén vào thư mục tạm mới, node kiem-tra.cjs đạt SAN SANG, seed hai lần an toàn, node --test đạt 12/12 (0 lỗi, 0 bỏ qua), node scripts/e2e.cjs đạt toàn luồng không lỗi console, chỉ loopback. Đã mở ERD.html bằng trình duyệt, kiểm liên kết tài liệu và 38 mã duy nhất. node app.cjs chạy tại http://127.0.0.1:3000 và trang trực tiếp hiện 3 tin. Đã hoàn tất phần cục bộ. S08 đã có kho GitHub. Chưa có ảnh đồng hồ thật, điện thoại thật hay máy in để kiểm tra phần cứng. Khi nối lại, giữ nguyên dữ liệu, dùng README.md và docs/DEMO.md.

- Đợt sửa P0–P3 ngày 19/12/2026. Sửa hạn kỳ đầu, giảm nợ và xác nhận hoàn riêng, kỳ báo cáo, 7 ý định AI bổ sung, cảnh báo OCR và S08. Không có hóa đơn cũ sai hạn trước ngày nhận hoặc hợp đồng đã thanh lý trong DB máy này. Đã thử migration trên bản sao, sao lưu .local/truoc-nang-cap-*.sqlite, nâng DB lên v2 và khởi động lại. 294 hóa đơn, 29 bảng, 34 FK. node --test đạt 21/21, node scripts/e2e.cjs qua cả xác nhận hoàn. Chưa có ảnh đồng hồ thật. Đã đẩy commit [81a6bc4](https://github.com/tio-hash/NhaTro/commit/81a6bc4) lên GitHub.

- A05 · Sửa phân tích khoảng tháng cho doanh thu, chi phí và lợi nhuận. Chỉ đếm phòng trống theo khu và chủ, loại phòng giữ chỗ. Hai bài hồi quy trong test/revision.test.cjs. node --test đạt 23/23, không lỗi, không bỏ qua. Bản sửa AI này chưa commit.
