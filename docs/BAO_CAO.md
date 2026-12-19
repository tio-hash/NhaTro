# Báo cáo đồ án Nhà Mình

## 1. Phân tích và thiết kế hệ thống

Mục tiêu là giảm nhập trùng, tránh nhầm giữa tiền phải thu và tiền đã nhận, đồng thời cho người thuê đối chiếu chi phí. Bốn điểm truy cập là trang khách, chủ, người thuê và quản trị. [Phân tích](PHAN_TICH.md) mô tả tác nhân, ma trận quyền và hành trình của POST /reading qua giao diện, router, bộ điều khiển, dịch vụ, mô hình và SQLite. App và tài nguyên nằm trên một máy nên vẫn có thể trình diễn khi mất mạng.

## 2. Thiết kế dữ liệu

Migration phiên bản 2 có 29 bảng, 34 khóa ngoại và hai khung nhìn. Phòng thuộc một tầng. Hợp đồng nối nhiều hồ sơ qua members, tách khỏi thông tin đăng nhập. Bảng giá có hiệu lực theo kỳ. lines giữ bản chụp giá, lượng, chỉ số và thành tiền. payments ghi trạng thái, balances tính nợ từ số thực thu. deposits và ledger tách dòng cọc với hoạt động kinh doanh. Tra [sơ đồ](ERD.html), [từ điển](ERD.md) và server/001.sql cùng server/002.sql.

## 3. Giao diện và trải nghiệm

Trang chủ có bộ lọc phòng trống và đặt lịch. Chủ vào thẳng Tổng quan, người thuê thấy nợ và hạn, quản trị thấy tài khoản. Bộ chọn kỳ dùng nhãn tiếng Việt. Bảng rộng chuyển thành thẻ trên điện thoại. Màn OCR hỗ trợ kéo bằng chuột hoặc chạm. Xem [trang đầu](anh/trang-chu.png), [tổng quan](anh/tong-quan.png), [sơ đồ](anh/so-do.png), [người thuê](anh/nguoi-thue.png) và [quản trị](anh/quan-tri.png).

## 4. Nghiệp vụ và kết quả định lượng

Bài thử test/money.test.cjs chạy với tháng 05/2026 trọn kỳ trên SQLite riêng. Giá được lấy từ hợp đồng và bảng giá trong DB.

| Khoản | Cách tính | VND |
|---|---|---:|
| Thuê | Trọn tháng | 3.000.000 |
| Điện | (1.250 − 1.200) × 3.500 | 175.000 |
| Nước | (94 − 90) × 15.000 | 60.000 |
| Internet | 1 × 100.000 | 100.000 |
| Giữ xe | 1 × 80.000 | 80.000 |
| Vệ sinh | 1 × 50.000 | 50.000 |
| **Tổng** | | **3.465.000** |

| Thời điểm | Đã thu | Dư nợ | Thực chi | Lợi nhuận |
|---|---:|---:|---:|---:|
| Báo trả chưa duyệt | 0 | 3.465.000 | 0 | 0 |
| Duyệt một phần và đã chi | 2.000.000 | 1.465.000 | 400.000 | 1.600.000 |
| Thu hết | 3.465.000 | 0 | 400.000 | 3.065.000 |
| Hoàn cọc 3.000.000 | 3.465.000 | 0 | 400.000 | 3.065.000 |

Đổi người sau 15/05 trong test/edges.test.cjs với giá 3.100.000, dịch vụ miễn phí. Hai hợp đồng lần lượt tính 1.500.000 và 1.600.000. Khấu trừ cọc 50.000 chỉ xuất hiện một lần trong thu khác. Test cố ý đưa người thứ hai không hợp lệ vào sau khi tạo hợp đồng, rollback để lại 0 hợp đồng.

Với giá 3.100.000 đ và sử dụng 15/31 ngày, nghĩa vụ còn 1.500.000 đ. Thu 0 hoặc 1 triệu thì còn nợ tương ứng 1.500.000 hoặc 500.000 đ. Thu 2 triệu hoặc đủ tháng thì cần hoàn 500.000 hoặc 1.600.000 đ. Chỉ chi khi chủ xác nhận đã hoàn. Không giảm điện nước.

## 5. Quyền và tính toàn vẹn

Đặt lại qua thư cục bộ, băm mật khẩu và mã, CSRF, kiểm tra phiên và phân quyền theo quan hệ dữ liệu. Chặn tải tệp chéo chủ và chéo người thuê. Yêu cầu phê duyệt lặp không tạo thêm thu. Lịch hẹn dùng chỉ mục duy nhất có điều kiện. Không lấy tổng tiền từ trình duyệt. Không lưu ảnh đồng hồ trên đĩa. Máy chạy demo và người xem tệp cục bộ phải đáng tin cậy.

## 6. Nâng cao và AI

Sơ đồ tầng, ba mốc hết hạn, tin trống, đặt lịch, SSE có nối lại, báo cáo XLSX và PDF cùng giao diện thích ứng. Năm tính năng AI có mô tả, dữ liệu đầu vào và giới hạn trong [AI.md](AI.md). Q1–Q4 đã so với SQL độc lập. Trên mẫu ngày 19/12/2026, chủ thứ nhất có 8 hóa đơn nợ 28.966.790 đ, 2 phòng thiếu hóa đơn, 4 phòng tăng điện trên 30%, 4 hợp đồng sắp hết trong 30 ngày. Lợi nhuận dòng tiền từ 01/07 đến 19/12 là 250.201.500 đ.

## 7. Kiểm thử và trình bày

| Lệnh | Quan sát |
|---|---|
| node kiem-tra.cjs | SAN SANG, Node 26.15.0, Git 2.51.2, trình duyệt 159.0.8154.108, 3 ảnh thử đều đọc đúng |
| node scripts/seed.cjs | Khởi tạo theo ngày máy, chạy lại giữ nguyên. Bản mẫu có 24 phòng, 294 hóa đơn |
| node --test | 21 bài qua, 0 lỗi, 0 bỏ qua. HTTP trên cổng tạm, kiểm tra thuật toán và SQLite |
| node scripts/e2e.cjs | Khách và 3 vai trò, 4 chiều rộng, kiểm nối lại SSE, sửa OCR, thu tiền, tải và đọc lại tệp. Không ghi nhận lỗi console hay yêu cầu ra ngoài loopback trong lần chạy đạt |
| node scripts/erd.cjs | Tái tạo sơ đồ HTML và từ điển từ migration |

Lỗi đã xử lý gồm thiếu tệp JS trong danh sách công khai, bảng khó thao tác trên màn nhỏ, và kiểm tra gửi lặp bị ảnh hưởng khi ẩn thông tin thanh toán. Giới hạn còn lại gồm ảnh OCR thử nhân tạo, chưa kiểm máy in vật lý hoặc thiết bị điện thoại thật, chưa thử tải lớn. Ngoại tuyến kiểm qua chặn truy cập từ trang thử. Thư và đối soát chạy nội bộ. Kho GitHub đã công bố tại [tio-hash/NhaTro](https://github.com/tio-hash/NhaTro). Xem [38 mục](DOI_CHIEU.md), [demo](DEMO.md), [thuyết trình](THUYET_TRINH.md) và [vấn đáp](VAN_DAP.md).
