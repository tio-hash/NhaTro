# Phân tích hệ thống

## Bài toán và tác nhân

Chủ nhiều khu cần biết ai đang ở đâu, chỉ số nào còn thiếu và khoản nào đã thực thu. Người thuê cần đối chiếu từng dòng phí, báo trả và nhận phản hồi sửa chữa. Quản trị cấp quyền và giám sát, khách tìm phòng và giữ lịch. Hệ thống hỗ trợ một máy chủ cục bộ, nhiều phiên độc lập.

| Ca sử dụng | Khách | Người thuê | Chủ | Quản trị |
|---|---|---|---|---|
| Tìm tin, hỏi tin công khai, đặt lịch | Có | Có | Có | Có |
| Đổi, xem, hủy lịch khách | Có mã | Có mã | Có mã | Có mã |
| Quản lý vai trò, khóa, xem nhật ký | — | — | — | Toàn hệ thống |
| Không gian và người ở | Tin công khai | Phòng, hồ sơ liên kết | Ghi trong phạm vi sở hữu | Giám sát toàn bộ |
| Hợp đồng, cọc, bàn giao, giá, chỉ số | — | Đọc hợp đồng liên kết | Đọc và ghi | Giám sát |
| Hóa đơn và biên nhận | — | Xem theo hợp đồng | Lập, tải, in | Giám sát và tải |
| Thanh toán | — | Báo trả | Đối soát, thu tiền | Giám sát |
| Sự cố, thông báo | — | Báo sửa, xem phản hồi và hộp thư cá nhân | Cập nhật, gửi, đọc hộp thư cá nhân | Xem sự cố, hộp thư riêng |
| Báo cáo và xuất tệp | — | — | Theo khu thuộc mình | Toàn hệ thống |
| Trợ lý, OCR, dự báo, bất thường | — | — | Theo quyền sở hữu | — |

## Kiến trúc và đường đi của yêu cầu

- app.cjs mở cơ sở dữ liệu và node:http. server/db.cjs đọc phiên bản SQLite, chạy lần lượt 001.sql và 002.sql trong giao dịch, cung cấp truy vấn tham số, đồng hồ và kiểm tra kiểu. server/model.cjs xây tập bản ghi được phép, ràng buộc theo chủ hoặc thành viên đã liên kết. Xem [sơ đồ](ERD.html).
- Ví dụ khi chủ chốt điện, public/views.js dựng biểu mẫu. public/main.js gửi POST /reading cùng cookie và CSRF. server/router.cjs lọc Host, phương thức, phiên, kích thước và vai trò, gọi bộ điều khiển features.command. rental.cjs tìm hợp đồng trong phạm vi, xác minh kỳ và chỉ số cũ, ghi số mới, thử lập hóa đơn, thông báo và ghi nhật ký trong cùng giao dịch. Lỗi trả về trường cần sửa và rollback.
- Sau commit, router phát mã thông báo đến đúng phiên SSE. Trình duyệt nạp GET /api, nhận lại mô hình đã lọc, dựng view. GET /file tái kiểm quyền trước khi xuất. Mã giao diện tĩnh chỉ được phục vụ theo danh sách trong router. Tệp DB, mẫu mật khẩu và thư nằm ngoài public.
- community.cjs xử lý lịch, cảnh báo và sửa chữa. report.cjs tính chỉ số và xuất tệp. search.cjs, analytics.cjs và assistant.cjs chia sẻ các phép lọc. Đồng hồ UTC+7 theo ngày Việt Nam, thời điểm hết phiên và mã tính theo mili giây Unix.

## Quy tắc vận hành

1. Định danh phòng theo tầng trong chuỗi chủ → khu → tòa → tầng. Trạng thái suy từ đợt bảo trì mở, hợp đồng đang hiệu lực hoặc sắp bắt đầu. Ký hoặc bảo trì ẩn tin và hủy lịch tương lai. Không tự đăng lại khi trả phòng. Một khung giờ 30 phút chỉ có một lịch đang chờ hoặc được duyệt nhờ chỉ mục duy nhất có điều kiện.
2. Hợp đồng giữ giá thuê khi ký, danh sách người ở, số xe và chỉ số ban đầu. Không chấp nhận giao ngày trên cùng phòng hoặc người thuê. Số người không vượt sức chứa. Nhận cọc và ghi hiện trạng thiết bị tại lúc ký. Cập nhật tình trạng trước thanh lý để chốt biên bản trả. Gia hạn tạo lịch sử. Nếu đã chốt kỳ cuối lẻ ngày thì ký tiếp từ ngày kế.
3. Ngày đầu và ngày kết thúc đều tính tiền. Khi đổi người, lượt sau bắt đầu sớm nhất vào ngày kế tiếp. Tiền phòng và phí cố định nhân số ngày thuộc hợp đồng chia số ngày thực của tháng, làm tròn từng dòng đến đồng. Giữ xe nhân thêm số xe. Chốt đủ bảng giá theo khu cho cả năm loại, miễn phí dùng giá 0. Bản giá gần nhất có kỳ hiệu lực không sau kỳ tính sẽ áp dụng đến khi có bản mới. Đã chốt thì giữ nguyên từng dòng.
4. Đồng hồ theo hợp đồng và loại, nhập đến 0,001 kWh hoặc m³. Dùng chỉ số đầu khi mới thuê hoặc thay đồng hồ từ đầu tháng. Sau đó cần số cuối tháng liền trước trên cùng đồng hồ. Lượng tiêu thụ bằng cuối trừ đầu. Không nội suy khi thiếu. Người bàn giao đọc số cuối, lượt mới lấy số đó làm mốc. Ghi đủ sẽ tự lập hóa đơn, hạn ngày 10 cùng kỳ. Kỳ đầu nhận sau ngày 10 có hạn bằng ngày nhận cộng 7 ngày lịch. Chạy bù giữ mốc kỳ gốc. Kiểm tra lúc mở máy chủ, mỗi 60 giây và khi chủ nhấn Chạy bù. UNIQUE theo hợp đồng và kỳ ngăn trùng.
5. Khoản chờ hoặc bị từ chối không giảm nợ. Lúc thu, đọc lại dư nợ trong BEGIN IMMEDIATE, giới hạn số tiền và kiểm trạng thái hoặc mã giao dịch. Tiền hóa đơn chỉ tính từ payments đã thu theo ngày xác nhận. ledger ghi khoản thu khác và chi đã trả. Lợi nhuận tiền mặt bằng thực thu hóa đơn cộng thu khác trừ chi. Tiền cọc hoàn trả không tính doanh thu. Phí giữ lại phải có lý do, chỉ ghi một khoản thu khác. Dư nợ không tự tất toán khi thanh lý. Khi thanh lý sớm, adjustments giảm tiền thuê và phí cố định theo ngày, giữ nguyên điện nước và hóa đơn gốc. Dư nợ bằng phần nghĩa vụ sau giảm vượt tiền đã thu. Chỉ phần đã thu vượt nghĩa vụ mới cần hoàn. Xác nhận thực trả một lần tạo phiếu chi và liên kết qua adjustments.ledger. Hóa đơn và nợ theo kỳ lập, thực thu và thực chi theo ngày xác nhận.
6. Lấp đầy tại cuối ngày cuối kỳ đã qua hoặc ngày hôm nay cho tháng đang mở. Mẫu số là phòng đã tồn tại, trừ bảo trì tại mốc đó. Tử số là phòng có hợp đồng, không tính phòng đã thanh lý trong ngày. Trống bằng 100% trừ lấp đầy. Không có mẫu số thì hiện gạch ngang. Nợ theo kỳ phản ánh số còn lại lúc tra cứu, có thể thay đổi sau khi trả. Đồ thị và tệp gồm 6 kỳ đến kỳ chọn. Tháng tương lai không phải ảnh chụp dự báo, dùng màn dự báo riêng.
7. Cảnh báo chọn mốc gần nhất trong 30, 7, 1 ngày tính cả hôm nay. Mỗi bộ người nhận, hợp đồng, ngày hết hạn và mốc chỉ tạo một lần. Đồng hồ không chạy khi tắt app. Mở lại gửi mốc phù hợp hiện tại. SSE dùng id tăng dần và Last-Event-ID, chỉ truyền mã, nạp lại hộp thư từ SQLite.

## Kiểm soát và giới hạn

Mật khẩu scrypt bất đồng bộ có salt ngẫu nhiên, so sánh thời gian cố định. Cookie HttpOnly, SameSite Strict, Secure khi HTTPS. Phiên mới khi đăng nhập, hết sau 8 giờ, thu hồi khi đổi quyền, khóa, đăng xuất hoặc đặt lại. Mã khôi phục và lời mời chỉ lưu bản băm trong DB. Giới hạn tần suất trong tiến trình. SQL tham số hóa, tên bảng do máy chủ chọn, văn bản nhập được mã hóa khi dựng HTML. Ảnh OCR chuyển PNG và đọc trong worker. Dữ liệu demo cần máy tin cậy. Cần thay hộp thư, thiết lập HTTPS, sao lưu và kiểm thử tải trước khi triển khai nhiều máy. Mô hình đọc theo tập và lọc trên bộ nhớ phù hợp quy mô đồ án, chưa đo tải lớn.
