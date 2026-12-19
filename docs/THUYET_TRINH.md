# Đề cương thuyết trình

## 1 · Vấn đề cần giải quyết

Một phòng có thể đổi người giữa kỳ. Một hóa đơn có thể thanh toán nhiều lần. Chủ cần số liệu tổng hợp còn người thuê cần biết chính xác từng dòng phí. Giới thiệu trang khách và ba vai trò đăng nhập.

![Trang đầu](anh/trang-chu.png)

## 2 · Một máy có thể chạy toàn bộ ứng dụng

Mở sơ đồ [ERD.html](ERD.html). Chỉ đường từ users đến sites, buildings, floors và rooms. Đi tiếp từ leases qua meters, readings, bills, lines và payments. Mô tả sự khác nhau giữa tài khoản và người có tên trong hợp đồng.

## 3 · Từ tìm phòng đến ký hợp đồng

Khách lọc tin trống và đặt lịch. Chủ duyệt, tạo hồ sơ và ký. Khi ký, tin đóng, lịch tương lai bị hủy, phòng đổi trạng thái. Minh họa lọc tầng, bảo trì và ngày hết hạn.

![Sơ đồ](anh/so-do.png)

## 4 · Tính đúng và thu đúng

Chốt đủ hai đồng hồ, kiểm từng dòng hóa đơn rồi thanh toán từng phần. Dùng ví dụ 3.465.000 đ, sau lần duyệt đầu còn 1.465.000 đ. Cọc ở sổ riêng. Thanh lý sớm giảm nghĩa vụ trước, chỉ ghi chi khi trả lại phần thu vượt. Thử lại yêu cầu trùng và giải thích giao dịch.

![Hóa đơn minh họa phụ thuộc ngày ký](anh/hoa-don.png)

## 5 · Cập nhật giữa các phiên

Gửi bảo trì từ chủ tới người thuê. Chỉ ra mã thông báo, số chưa đọc và hành vi sau khi kết nối lại. Mở phiếu sửa chữa và xem diễn biến.

![Hộp thư](anh/thong-bao.png)

## 6 · Năm chức năng chạy tại máy

Hỏi giá từ tin, đọc một ảnh, đối chiếu ngày và số đo. Phân biệt cảnh báo theo nền với Q2. Trình bày dự báo 3 kỳ và sai số của 2 cách dự báo. Hỏi Q4 rồi quay về tổng quan.

![Dự báo](anh/du-bao.png)

## 7 · Bằng chứng và giới hạn

Chạy node --test và trình bày kịch bản E2E. Tải báo cáo, đối chiếu khu, kỳ, số thực thu. Nêu giới hạn ảnh thật, email cục bộ, giao dịch thủ công và giới thiệu kho [tio-hash/NhaTro](https://github.com/tio-hash/NhaTro). Kết thúc bằng câu hỏi từ [vấn đáp](VAN_DAP.md).
