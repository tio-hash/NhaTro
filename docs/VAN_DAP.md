# Vấn đáp gắn với mã nguồn

**Vì sao dùng SQLite?** Phù hợp một máy Windows và không cần cài dịch vụ. kit/sqlite.cjs bật khóa ngoại. server/db.cjs dùng BEGIN IMMEDIATE để tuần tự hóa thao tác ghi. Có giới hạn khi nhiều người cùng ghi hoặc cần truy vấn lớn.

**Ai được phép xem hóa đơn?** server/model.cjs lọc theo chủ khu hoặc theo members và people.user. server/report.cjs gọi find trên tập đã lọc cả khi tải bằng ID trực tiếp.

**Vì sao cần cả cookie và CSRF?** Trình duyệt tự gửi cookie. POST phải có thêm mã CSRF của phiên trong tiêu đề. server/auth.cjs thay phiên khi đăng nhập và thu hồi lúc khóa.

**Làm thế nào lấy lại mật khẩu khi không có mạng?** server/auth.cjs phát mã ngẫu nhiên, lưu băm kèm hạn 15 phút, tạo thư ngoài public. Đặt lại thành công thu hồi toàn bộ mã và phiên. Người có quyền đọc máy cũng có thể đọc thư nên cần thay cơ chế khi triển khai thật.

**Chặn hai hợp đồng trùng như thế nào?** rental.overlap kiểm khoảng giao trên cả hai đầu ngày trong giao dịch. Kiểm thêm từng thành viên, sức chứa và bảo trì. Nếu lỗi sau khi ghi một phần, hàm tx rollback. Xem test/money.test.cjs.

**Thiếu nước có tính 0 không?** rental.calculate trả danh sách thiếu. missingPeriods chỉ tạo bills và lines khi có đủ dữ liệu. Khóa duy nhất lease, period ngăn tạo hai lần.

**Giá dịch vụ đổi thì hóa đơn cũ thế nào?** Chọn giá có hiệu lực gần nhất khi chốt. Đơn giá đã chốt và lượng được lưu trên lines. Mỗi hợp đồng có đồng hồ riêng để không cộng nhầm tháng đổi người.

**Có thể duyệt hai lần hoặc thu thừa không?** rental.cjs yêu cầu trạng thái chờ và kiểm lại balances.debt khi ghi. Mã ref chống phát lại yêu cầu. Nợ chỉ giảm theo khoản đã xác nhận. Không chuyển tiền ngân hàng.

**Tại sao lãi và số phải thu khác nhau?** report.metrics cộng dòng tiền thực theo ngày duyệt và ledger. Phải thu theo kỳ của hóa đơn. Nhận và hoàn cọc ở bảng riêng. Xem bảng ví dụ trong BAO_CAO.md.

**Tính lấp đầy khi không có phòng khả dụng ra sao?** Trả null để hiển thị gạch ngang. Dùng ngày cuối kỳ hoặc hôm nay và lịch sử bảo trì. Không chia cho 0.

**Nếu mất kết nối thông báo thì sao?** server/router.cjs giữ id gần nhất, gửi lại các id lớn hơn trong hộp thư của đúng phiên. public/main.js nạp lại trạng thái. scripts/e2e.cjs đóng luồng đang mở rồi kiểm lần nhận tiếp theo.

**Tranh chấp lịch xem xử lý ở đâu?** reservation trong 001.sql là chỉ mục duy nhất cho lịch chờ hoặc đã duyệt. Hủy hoặc từ chối sẽ trả khung giờ. Mã khách được băm.

**Trợ lý có sinh SQL tùy ý không?** Không. server/assistant.cjs nhận diện một trong bốn ý định, kiểm tham số và gọi hàm chỉ đọc. Chủ khác có tập phòng khác. Câu mơ hồ được hỏi lại.

**Tại sao 100 kWh lên 130 không vào Q2?** Điều kiện là lớn hơn 30%. Q2 dùng lượng tiêu thụ và phép nhân chéo. A03 còn xét ngưỡng trung vị và MAD độc lập.

**Có nhìn trước dữ liệu khi đánh giá dự báo không?** server/analytics.cjs cắt chuỗi tới trước tháng kiểm tra. Chọn giữa giữ tháng cuối và hồi quy bằng MAE từng chuỗi. Chỉ dùng các tháng hoàn tất. MAE một bước chưa chứng minh độ chính xác ở xa hơn.

**OCR có thể tự chốt sai không?** kit/ocr.cjs chỉ trả chữ, số và điểm tin cậy. Màn hình cho sửa trước khi xác nhận. Máy chủ còn kiểm tra thứ tự kỳ và số không lùi.

**Phần nào cần bổ sung khi triển khai ngoài trường?** Cần thử ảnh thực, thiết bị thật, có chính sách bảo vệ dữ liệu, xác thực email thật, sao lưu, kiểm thử tải và hạ tầng HTTPS. Nếu tích hợp ngân hàng, cần kênh xác nhận và đối soát có kiểm soát riêng.
