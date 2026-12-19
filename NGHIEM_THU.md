# Đối chiếu đề bài và kiểm thử

DE_BAI.md giữ nội dung đề gốc. Các mã dưới đây do bộ hướng dẫn đặt để theo dõi. Cột kiểm thử là cách triển khai và chứng minh được đề xuất. Đề gốc không ấn định framework, số bảng, cổng thanh toán, dịch vụ email, mô hình AI, hosting hay điểm cụ thể. Theo yêu cầu của sinh viên, tất cả mục nâng cao và AI đều nằm trong phạm vi.

Khi làm bài, tạo bản theo dõi trong docs/DOI_CHIEU.md. Mỗi mã có trạng thái, màn hình hoặc URL, tệp xử lý, dữ liệu thử, thao tác, kết quả mong đợi, kết quả đã quan sát và test hoặc ảnh minh chứng. Chỉ ghi đạt khi có bằng chứng. Phân biệt đã viết, đã kiểm thử tự động, đã kiểm thử trên giao diện, chưa kiểm và bị chặn. Không tính một dòng trong bảng này là bằng chứng tính năng đã chạy.

## 14 phân hệ chính

| Mã | Nội dung | Cách kiểm tra |
| --- | --- | --- |
| C01 | Tài khoản | Đăng ký người thuê và đăng nhập. Chủ trọ do admin cấp hoặc duyệt. Thử tự nâng quyền phải bị từ chối. Đăng xuất, đặt lại mật khẩu, thử lại liên kết đã dùng và liên kết hết hạn. |
| C02 | Khu trọ | Chủ A tạo, sửa và xem hai khu, mỗi khu có tòa và tầng. Chủ B không truy cập được, kể cả khi đổi ID. Kiểm tra xóa khi có bản ghi con. |
| C03 | Phòng trọ | Thêm, sửa giá, tìm theo mã, lọc tầng và trạng thái. Xóa phòng thử chưa có dữ liệu. Chặn xóa phòng đang thuê. Bảo trì, ký và thanh lý cập nhật sơ đồ. |
| C04 | Người thuê | Tạo hồ sơ, liên kết tài khoản, cập nhật liên hệ. Qua hai hợp đồng vẫn xem được lịch sử. Người thuê khác không xem được hồ sơ. |
| C05 | Hợp đồng | Lập, gia hạn, thanh lý, nhận cọc, hoàn hoặc khấu trừ có lý do. Thử ký trùng thời hạn và thanh lý hai lần. Đối chiếu số dư cọc và công nợ. |
| C06 | Dịch vụ | Cấu hình điện, nước, Internet, giữ xe và vệ sinh. Gán theo phạm vi, số lượng và thời gian hiệu lực. Đổi giá kỳ mới không làm thay đổi hóa đơn đã chốt. |
| C07 | Điện nước | Nhập kỳ, chỉ số cũ và mới của từng loại. Tự tính mức dùng và tiền. Từ chối số âm, chỉ số lùi, bản ghi trùng kỳ và dữ liệu sai phòng. |
| C08 | Hóa đơn | Chốt đủ chỉ số tạo hóa đơn tự động. Chạy lại không nhân đôi. Thiếu dữ liệu thì báo rõ. Xem, tải PDF có dấu và in hóa đơn. Người thuê chỉ xem hóa đơn đúng hợp đồng. |
| C09 | Thanh toán, công nợ | Người thuê gửi báo đã trả. Chủ xác nhận hoặc từ chối. Thử tiền mặt, trả một phần, trả hết, nộp thừa, bấm hai lần, thanh toán chờ duyệt. Đối chiếu biên nhận, dư nợ và quá hạn. |
| C10 | Thu chi | Tạo một chi phí và một khoản thu khác, kiểm tra báo cáo theo tháng, khu. Không cộng kép khoản trả hóa đơn. Hoàn cọc không làm sai lợi nhuận. |
| C11 | Sự cố | Người thuê gửi yêu cầu sửa. Chủ tiếp nhận, cập nhật xử lý, hoàn tất. Người gửi xem đúng diễn biến, phòng khác không đọc được. |
| C12 | Thông báo | Gửi tiền phòng, lịch bảo trì, nội quy đúng khu, phòng hoặc người thuê. Xem và đánh dấu đã đọc. Tài khoản ngoài phạm vi không nhận. |
| C13 | Báo cáo | Đồ thị doanh thu, tỷ lệ lấp đầy và công nợ khớp danh sách chi tiết theo bộ lọc. Thử khu chưa có phòng, kỳ không có thu, kỳ có nợ một phần. |
| C14 | Tài sản | Theo dõi thiết bị và nội thất, số lượng, tình trạng, gán phòng, biên bản lúc nhận và trả. Tra lại lịch sử hư hỏng sau thanh lý. |

## 7 chức năng nâng cao

| Mã | Nội dung | Cách kiểm tra |
| --- | --- | --- |
| N01 | Sơ đồ tầng | Chọn khu, tòa, tầng và mở chi tiết từ phòng trên sơ đồ. Có nhãn trạng thái cùng màu. Thử phòng trống, đang thuê và bảo trì. |
| N02 | Sắp hết hạn | Danh sách và cảnh báo theo mốc 30, 7, 1 ngày. Thử hôm nay, đúng 30, 31, quá hạn và hợp đồng đã gia hạn. Mỗi mốc chỉ gửi một lần cho cùng ngày hết hạn. |
| N03 | Tin đăng | Đăng, sửa, ẩn, tìm và lọc phòng trống theo khu vực, giá, diện tích và tiện ích. Ký hợp đồng xong tin không còn nhận lịch. Ẩn thông tin người ở. |
| N04 | Đặt lịch | Khách hoặc người thuê chọn giờ tương lai, nhận xác nhận, đổi hoặc hủy. Chủ duyệt, từ chối. Hai yêu cầu đồng thời cho một khung giờ không thể cùng giữ chỗ. |
| N05 | Thời gian thực | Hai phiên riêng biệt. Chủ gửi, người thuê thấy không cần tải lại, số chưa đọc đổi ngay. Mất kết nối rồi kết nối lại không thiếu hoặc trùng thông báo. |
| N06 | Excel và PDF | Tải cả XLSX và PDF từ màn báo cáo đã lọc. Kiểm tra kỳ, khu, tổng, tiếng Việt, tiền dạng số trong Excel, tệp mở được và quyền tải. Kiểm riêng PDF hóa đơn ở C08. |
| N07 | Điện thoại | Thử 360, 390, 768 và 1366 px. Kiểm tra thanh điều hướng, phòng, form, bảng, biểu đồ, OCR và thao tác thanh toán. Không tràn ngang toàn trang. |

## 5 chức năng AI

| Mã | Nội dung | Cách kiểm tra |
| --- | --- | --- |
| A01 | Chatbot | Hỏi phòng trống, giá dịch vụ, giờ giấc, nội quy bằng tiếng Việt, có và không dấu. Sửa nội quy rồi hỏi lại. Trả lời kèm nguồn phù hợp quyền, biết hỏi lại nếu thiếu khu hoặc dữ liệu. |
| A02 | OCR | Thử ảnh điện và nước khác nhau, cắt vùng số, nhận dạng, hiện điểm tin cậy, sửa và xác nhận. Ảnh mờ được phép nhập tay. Kết quả chưa xác nhận không tự ghi chỉ số. Kiểm tra ảnh số thật khi có, ghi rõ giới hạn khi chỉ có ảnh thử. |
| A03 | Bất thường | So điện và nước riêng theo phòng, so kỳ trước và nền lịch sử. Thử bình thường, tăng đột biến, kỳ trước bằng 0, thiếu kỳ và đổi người thuê. Có lý do, đơn vị và mức tăng. |
| A04 | Dự báo | Dự báo cả doanh thu lẫn tỷ lệ phòng trống từ các tháng đã kết thúc. Thay dữ liệu lịch sử và chạy lại. Có phương pháp, sai số đối chiếu, kỳ dự báo và cảnh báo thiếu dữ liệu. |
| A05 | Trợ lý chủ nhà | Chạy Q1–Q4 bên dưới, mỗi câu thêm hai cách nói. Đổi chủ, tháng, ngưỡng và dữ liệu, so kết quả với truy vấn độc lập. Từ chối thao tác sửa và câu hỏi vượt quyền. |

### Bốn câu hỏi phải chạy đúng nguyên văn

| Mã | Câu hỏi của đề | Kiểm tra độc lập |
| --- | --- | --- |
| Q1 | Tháng này còn những phòng nào chưa đóng tiền? | Lọc hóa đơn kỳ hiện tại có dư nợ dương, ghi rõ chưa trả và trả thiếu. Tách phòng chưa lập hóa đơn. Xác nhận trả đủ thì phòng biến mất khỏi danh sách nợ. |
| Q2 | Phòng nào có mức tiêu thụ điện tăng trên 30% so với tháng trước? | So kWh tiêu thụ, không so số tiền hay chỉ số lũy kế. 100 lên 130 không thuộc, 100 lên 131 thuộc. Không chia cho 0. |
| Q3 | Có bao nhiêu hợp đồng sẽ hết hạn trong 30 ngày tới? | Đếm hợp đồng hiệu lực từ hôm nay đến hết ngày thứ 30 theo ngày tại Việt Nam. Gia hạn ra ngoài khoảng thì số đếm giảm. |
| Q4 | Tổng lợi nhuận trong 6 tháng gần nhất là bao nhiêu? | Dùng tháng hiện tại và 5 tháng liền trước. Hiện khoảng ngày, các khoản thu chi, tổng và quy ước tính. Đối chiếu đúng cùng kỳ trên dashboard. |

## 8 yêu cầu sản phẩm

| Mã | Sản phẩm | Bằng chứng cần có |
| --- | --- | --- |
| S01 | Website hiện đại, dễ dùng | Điều hướng theo vai trò. Kiểm thử luồng chính, tải, rỗng, lỗi và thành công trên máy tính lẫn điện thoại. |
| S02 | CSDL và ERD | Script tạo hoặc migration, ràng buộc, chỉ mục, từ điển dữ liệu, sơ đồ ERD đọc được khi mất mạng, trùng khớp các bảng thật. |
| S03 | Xác thực và phân quyền | Ma trận vai trò, kiểm thử quyền trên API, tải tệp, SSE và AI. Thử truy cập chéo chủ trọ và người thuê, thử sau đăng xuất. |
| S04 | Dữ liệu hợp lệ | Thử nhập sai kiểu, âm, trống, sai ngày, sai quan hệ và gửi trực tiếp lên máy chủ. Báo lỗi tiếng Việt cạnh trường nhập. |
| S05 | Nghiệp vụ thực tế | Chứng minh hợp đồng → chỉ số → hóa đơn → trả một phần → trả đủ → thanh lý. Thử lỗi giữa giao dịch để chứng minh rollback. |
| S06 | Dashboard | Tổng hợp và biểu đồ lấy từ SQLite. Cập nhật sau biến động và đối chiếu với Excel, PDF, trợ lý. |
| S07 | Dữ liệu mẫu | Seed có thể chạy lại an toàn, tài khoản từng vai trò, dữ liệu giả lập theo ngày hiện tại và lịch sử đủ dự báo. Hướng dẫn khởi tạo trên thư mục mới. |
| S08 | GitHub và hướng dẫn | README, lệnh chạy từ bản sạch và mã nguồn đầy đủ. Chỉ ghi đã nộp GitHub khi đã kiểm tra được đường dẫn repo và quyền truy cập. Nếu chưa cho phép công bố, ghi rõ phần chờ và hướng dẫn đăng. |

## Phép thử tính tiền dùng chung

Giá phòng 3.000.000 đ. Điện từ 1.200 lên 1.250 kWh, đơn giá 3.500 đ, thành tiền 175.000 đ. Nước từ 90 lên 94 m³, đơn giá 15.000 đ, thành tiền 60.000 đ. Internet 100.000 đ, một xe 80.000 đ, vệ sinh 50.000 đ. Tổng phải thu **3.465.000 đ**. Sau khi duyệt thu 2.000.000 đ còn **1.465.000 đ**. Nếu chi phí đã trả là 400.000 đ, không có thu chi khác thì lợi nhuận theo dòng tiền tại thời điểm này là **1.600.000 đ**. Duyệt nốt phần còn lại thì dư nợ bằng 0, lợi nhuận là **3.065.000 đ**. Cọc hoàn lại 3.000.000 đ được theo dõi riêng.

## Đối chiếu 7 tiêu chí đánh giá

Báo cáo cần dẫn đến bằng chứng về phân tích và thiết kế hệ thống, thiết kế CSDL, giao diện và trải nghiệm, nghiệp vụ, bảo mật và phân quyền, nâng cao và AI, cuối cùng là báo cáo, thuyết trình và vấn đáp. Không suy ra tỷ trọng điểm từ thứ tự trong đề.
