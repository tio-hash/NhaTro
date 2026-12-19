# Kịch bản trình diễn 9 phút 30 giây

Chuẩn bị trước giờ bằng README. Mở thư mục vi-du, tài liệu ERD.html và cửa sổ riêng tư. Đăng nhập chu trên cửa sổ chính và thue2 trên cửa sổ riêng tư bằng tệp .local/tai-khoan.txt. Để bộ lọc Tất cả khu, đúng tháng seed. Đừng chiếu tệp mật khẩu. Để diễn lại nhiều lần, tạo DB_PATH mới trước mỗi buổi. Dùng bộ ảnh docs/anh để dự phòng khi máy chiếu có vấn đề.

| Thời gian | Thực hiện trực tiếp | Điều cần chỉ ra |
|---|---|---|
| 0:00–0:50 | Ngắt Wi-Fi, mở trang khách. Tìm “Ban công” hoặc “Bếp”, xóa lọc nếu chưa có kết quả. Chọn Hỏi về phòng và hỏi “gia dien”. Đặt giờ ngày mai lúc 10 giờ 30, lưu mã. | Nguồn bảng giá, giữ chỗ, Tra lịch hẹn để đổi hoặc hủy. Ảnh trang-chu và hoi-dap |
| 0:50–1:35 | Chủ mở Tổng quan, chuyển An Bình rồi Tất cả khu, chọn kỳ. Tải Excel và PDF, mở bằng phần mềm cục bộ. | Chỉ số, đồ thị, tổng lợi nhuận và bộ lọc. Ảnh tong-quan |
| 1:35–2:30 | Vào Trợ lý & dự báo, hỏi đủ bốn câu bên dưới trước khi sửa DB. Cuộn xuống biểu đồ và bảng bất thường. | Phân biệt nợ và thiếu dữ liệu. A101 tăng 31%, A102 đúng 30%. So MAE và đơn vị. Ảnh tro-ly, du-bao, canh-bao |
| 2:30–3:20 | Mở Tin & lịch hẹn, duyệt lịch vừa đặt, sửa tin. Mở Phòng trọ, lọc tòa, tầng và trạng thái. Mở chi tiết A104. Xem Khu trọ, Tòa nhà, Tầng và Dịch vụ. | Từ khu xuống phòng, màu và nhãn, giá có hiệu lực theo tháng. Ảnh so-do |
| 3:20–4:20 | Tạo hồ sơ giả mới trong Người thuê. Thêm tài sản cho A104. Lập hợp đồng từ hôm nay đến tháng sau cho A104, cọc 3 triệu, một xe, điện 1200, nước 90. | Chọn thành viên, tin A104 biến mất, trạng thái thuê, cọc và biên bản nhận |
| 4:20–5:20 | Ghi điện đúng hợp đồng, mở vi-du/12345.png, kéo chọn số, Đọc ảnh, sửa thành 1250, xác nhận. Lặp với 60789.png cho nước và sửa thành 94. | Trước khi chốt nước còn thiếu dữ liệu. Sau khi chốt tự sinh đúng một hóa đơn, chạy bù không trùng. Giá phòng và phí ngày lẻ tùy ngày ký. Ảnh ocr, hoa-don |
| 5:20–6:20 | Ở cửa sổ thue2 xem A102, mở PDF rồi Báo đã trả một phần nhỏ hơn số dư. Chủ vào Thanh toán, duyệt yêu cầu vừa gửi và tải biên nhận. Thu tiền mặt nốt phần thiếu ở Hóa đơn. | Trạng thái chờ chưa giảm nợ. Đổi giao dịch làm thay đổi Q1. Nhấn In hóa đơn rồi hủy hộp thoại nếu không cần giấy. Ảnh nguoi-thue |
| 6:20–7:10 | Chủ tạo khoản Chi 400.000 đ đúng khu và ngày. Người thuê báo sự cố, chủ cập nhật xử lý. Mở hộp thư người thuê và gửi thông báo đến A102 từ cửa sổ chủ. | Thông báo đến không cần tải lại, đánh dấu đã đọc. Ảnh thong-bao |
| 7:10–8:10 | Chủ gia hạn hợp đồng vừa tạo, cập nhật thiết bị, thanh lý với lý do, xem số cọc và lịch sử. Vào Hóa đơn để xem khoản còn phải thu. | Thanh lý không xóa nợ. Cọc hoàn không tính lãi. Có thể đăng lại tin khi phòng trống |
| 8:10–9:00 | Dùng cửa sổ thứ ba đăng ký email giả. Thử Quên mật khẩu và mở thư đúng email ở .local/outbox. Quản trị mở Tài khoản và Nhật ký. Thử cấp quyền chủ cho tài khoản mới chưa gắn dữ liệu. | Phân quyền, thu hồi phiên. Để thử liên kết dùng tài khoản người thuê khác đúng email hồ sơ, nhập mã Mời. Ảnh quan-tri |
| 9:00–9:30 | Bật chế độ điện thoại 360 px, mở ERD.html, trình bày một test rollback và đường đi POST /reading. | Ảnh di-dong, báo cáo và kết quả test |

## Sao chép từng câu

1. Tháng này còn những phòng nào chưa đóng tiền?
2. Phòng nào có mức tiêu thụ điện tăng trên 30% so với tháng trước?
3. Có bao nhiêu hợp đồng sẽ hết hạn trong 30 ngày tới?
4. Tổng lợi nhuận trong 6 tháng gần nhất là bao nhiêu?

Nếu muốn thử nhanh, dùng ngay hợp đồng A203 đang thiếu điện nước, xem chỉ số cũ gợi ý rồi nhập số lớn hơn. Để chứng minh đúng số 3.465.000 đ của đề với cả tháng, chạy `node --test test/money.test.cjs`. Đây là DB độc lập, khác số liệu và ngày ký trên A104.
