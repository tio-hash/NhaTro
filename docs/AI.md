# Năm chức năng AI chạy cục bộ

## A01 · Hỏi đáp

server/search.cjs chuẩn hóa về chữ thường, bỏ dấu, đổi đ, gom đồng nghĩa như wifi và Internet, tạo từ đơn và cặp từ kề. Mỗi tài liệu có vector đếm từ nhân trọng số nghịch tần suất tài liệu có làm trơn. Chuẩn hóa độ dài rồi lấy tích vô hướng với câu hỏi để xếp hạng cosine. Dữ liệu là tin đang mở, nội quy và các mức giá hiệu lực. Khách chỉ thấy nguồn từ khu có tin công khai. Tài khoản còn có phạm vi liên kết. Chọn phòng từ tin hoặc chọn khu để tránh nhầm. Tập tài liệu được tạo lại mỗi câu. Kết quả yếu thì hỏi lại. Xem test/search.test.cjs và ảnh [hỏi đáp](anh/hoi-dap.png).

## A02 · Đọc đồng hồ

Trong Điện nước chọn Ghi chỉ số. Dùng tệp JPEG, PNG hoặc camera mà trình duyệt hỗ trợ. Khoanh một dòng số, điều chỉnh tương phản hoặc xoay. public/ai.js cắt trên canvas và gửi PNG tới POST /ocr. kit/ocr.cjs dùng worker, Tesseract LSTM và dữ liệu eng.traineddata trong vendor. Giới hạn PNG 3 MiB, 4096 × 2048 và 4 triệu điểm ảnh. Một ảnh mỗi lượt, tối đa 30 giây. Hiển thị văn bản, chuỗi số và điểm 0–100. Không lấy số từ tên. POST /reading là thao tác riêng bắt buộc xác nhận. Điểm OCR không bảo đảm đúng. Hãy xem lại dấu thập phân, số 0 đầu và phần màu đỏ trên đồng hồ. E2E đổi tên ảnh, thử 12345 và 60789, cắt, sửa và xác nhận. Đã thử ảnh lỗi, chưa có ảnh đồng hồ thật để đo độ chính xác. [Màn OCR](anh/ocr.png).

Khi thiếu số hoặc điểm dưới 80, màn hình cảnh báo kiểm tra lại. Ảnh tổng hợp xoay 90 độ cần xoay về chiều đọc.

## A03 · Phát hiện bất thường

server/analytics.cjs tính riêng từng đồng hồ của hợp đồng, dùng lượng tiêu thụ thay vì số tích lũy. So với kỳ trước và tối đa 6 kỳ lịch sử. Từ 3 mẫu tính trung vị M và MAD là trung vị của |x − M|. Ngưỡng trên là M + max(3 × 1,4826 × MAD, 0,30 × M, 1). Thành phần tối thiểu giúp tránh cảnh báo chỉ vì MAD bằng 0. Cảnh báo khi vượt ngưỡng hoặc tăng trên 30% so kỳ liền trước. Kỳ trước thiếu hoặc bằng 0 không chia phần trăm. Không ghép nền của người thuê hoặc đồng hồ cũ. Đổi đồng hồ cần khởi tạo đầu kỳ. Q2 xét độc lập bằng so sánh chéo trên đơn vị phần nghìn. [Bảng cảnh báo](anh/canh-bao.png).

## A04 · Dự báo

Dữ liệu thực thu đã duyệt và tỷ lệ trống từng tháng lấy từ report.cjs. Tối đa 18 tháng đã kết thúc, tối thiểu 6 tháng. Tỷ lệ trống bắt đầu lại sau khoảng thiếu mẫu số. Từ tháng thứ 5, chỉ dùng các tháng trước để ước lượng tháng đó bằng đường thẳng bình phương tối thiểu và bằng giá trị gần nhất. MAE là trung bình độ lớn sai số, tính riêng cho đồng và điểm phần trăm. Chọn phương pháp có sai số thấp hơn cho từng chuỗi. Với hồi quy, khớp lại toàn lịch sử và dự báo các bước 2, 3, 4 vì bước 1 là tháng đang mở. Giữ tháng cuối cho ra ba số giống nhau khi được chọn. Chặn giá trị âm và tỷ lệ trên 100%.

Trên dữ liệu mẫu chủ thứ nhất ngày 19/12/2026, MAE hồi quy là 10.399.303 đ và 15,84 điểm phần trăm. Giữ tháng cuối có MAE 1.417.286 đ và 1,79 điểm, được chọn cho cả hai. Ba tháng 01–03/2027 cùng dự báo 49.020.000 đ và 25% trống. Đây là kiểm tra cuốn chiếu một bước trên dữ liệu mẫu, không đo trước được sai số ba tháng tương lai. Chưa mô hình hóa mùa vụ hay biến động thị trường. [Biểu đồ](anh/du-bao.png).

## A05 · Trợ lý chủ nhà

server/assistant.cjs có 4 nhóm ví dụ ý định gốc, dùng chung bộ xếp hạng với A01. Kiểm tra điểm tốt nhất, khoảng cách với nhóm khác và từ khóa phân biệt. Đọc kỳ, khu, số ngày, số tháng và phần trăm. Không nhận biểu thức SQL. Câu có ý sửa, vượt quyền, không rõ hoặc trộn ý định sẽ được yêu cầu hỏi lại. Liên kết đưa đến phân hệ tương ứng, giữ khu và kỳ. Bộ từ vựng hữu hạn nên có thể gặp câu dài, viết sai hoặc cách nói lạ không phân loại được. Đây là truy xuất và mô hình thống kê cục bộ, không sử dụng LLM.

| Ý định | Quy tắc | Hai cách thử thêm |
|---|---|---|
| Q1 | Hóa đơn còn dư dương, tách thiếu hóa đơn | ai chua thanh toan tien phong · phòng nào còn nợ tiền thuê |
| Q2 | Mức dùng tăng lớn hơn ngưỡng, mẫu trước dương | dien tang hon 30 phan tram · liệt kê phòng dùng điện tăng trên 30% |
| Q3 | Hiệu lực, từ ngày hiện tại đến hết ngày thứ N | hop dong sap dao han · hợp đồng kết thúc trong 30 ngày |
| Q4 | Cộng lợi nhuận dòng tiền theo tháng | lai rong 6 thang qua · tính lời lỗ trong 6 tháng |

Chạy `node --test test/assistant.test.cjs` để đối chiếu SQL độc lập, thay ngưỡng, chủ, dữ liệu và ngày. [Màn trợ lý](anh/tro-ly.png).

Trợ lý hỗ trợ thêm doanh thu đã thu, chi phí, tổng nợ hiện tại mọi kỳ, số phòng trống, tỷ lệ lấp đầy, phòng bảo trì và số người thuê riêng biệt. Lọc theo khu được phép. Cụm “so với tháng trước” chỉ nêu mốc so sánh. “Tháng trước”, “tháng vừa rồi” và “tháng gần nhất đã kết thúc” chỉ một tháng trước tháng hiện tại. Hỗ trợ tháng 5/2026, tháng 5 năm 2026 và khoảng 3, 6, 12 tháng gần nhất tính cả tháng đang mở.
