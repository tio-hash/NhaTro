# Nhà Mình · Quản lý nhà trọ ngoại tuyến

Một máy Windows chạy cả giao diện, máy chủ, SQLite, OCR và bộ truy vấn tiếng Việt. Có thể dùng cùng lúc nhiều cửa sổ trình duyệt. Không cần tải thư viện, đăng ký API hay cài máy chủ cơ sở dữ liệu.

![Tổng quan chủ nhà](docs/anh/tong-quan.png)

## Khởi động

Dùng Node.js 24 hoặc 26 cho Windows x64 và Chrome hoặc Edge. Giữ nguyên kit, vendor, vi-du, giấy phép và các tệp nhị phân. Từ thư mục chứa app.cjs, mở PowerShell.

```powershell
node kiem-tra.cjs
node scripts/seed.cjs
node app.cjs
```

Mở [Nhà Mình trên máy này](http://127.0.0.1:3000). Giữ terminal khi trình diễn, nhấn Ctrl+C để dừng. Những lần tiếp theo chỉ chạy `node app.cjs` hoặc nhấp đúp `chay.cmd`. Nếu thư mục đã có dữ liệu mẫu, bỏ qua bước seed. Chạy trực tiếp app với DB mới chỉ tạo cấu trúc trống. Nên seed trước đăng ký để có tài khoản quản trị. Seed dừng khi đã có tài khoản hoặc tệp thông tin đăng nhập, không xóa hay trộn dữ liệu.

Mở **.local/tai-khoan.txt** bằng Notepad hoặc chạy `Get-Content -Encoding UTF8 .local/tai-khoan.txt` trong terminal khác. Mật khẩu ngẫu nhiên riêng từng bản. Không quay phim hay chia sẻ tệp. Các địa chỉ dưới đây đều có đuôi `@example.test`.

| Tiền tố | Vai trò | Tình huống |
|---|---|---|
| admin | Quản trị viên | Đổi quyền, khóa tài khoản, xem nhật ký |
| chu | Chủ nhà | An Bình và Vườn Nắng, hỏi Q1–Q4 |
| chu2 | Chủ nhà | Sông Xanh, kiểm tra tách dữ liệu |
| thue | Người thuê | A101, đã gửi yêu cầu chờ duyệt |
| thue2 | Người thuê | A102, đang trả thiếu, có thể báo trả thêm |
| thue3 | Người thuê | C101 thuộc chủ thứ hai |

Tài khoản mới luôn là người thuê. Để cấp chủ nhà, quản trị mở **Tài khoản → Quản lý**. Để nhận phòng, chủ mở **Người thuê → Mời**, trao mã 24 giờ cho người dùng đúng email. Người thuê vào **Phòng của tôi → Liên kết hồ sơ**. Mã chỉ dùng một lần. Đăng nhập các vai trò bằng hồ sơ trình duyệt riêng, ví dụ Edge, Chrome và cửa sổ riêng tư.

Quên mật khẩu ở trang đầu sẽ tạo thư cho tài khoản hợp lệ trong **.local/outbox/**. Mở tệp mới nhất đúng địa chỉ, mở liên kết trên cùng máy hoặc nhập mã trong **Đặt lại mật khẩu**. Mã dùng một lần trong 15 phút. Tệp tài khoản demo ban đầu không thay đổi khi đặt mật khẩu mới. Hộp thư này chỉ phục vụ trình diễn trên máy tin cậy.

## Kiểm thử và phục hồi

```powershell
node --test
node scripts/e2e.cjs
node scripts/erd.cjs
```

Test dùng DB tạm riêng và cổng trống. E2E chạy ẩn, chặn yêu cầu của các trang kiểm thử ra ngoài origin loopback, cập nhật ảnh dữ liệu giả ở docs/anh. Tắt Wi-Fi và mở lại URL cục bộ để diễn tập. 127.0.0.1 chỉ truy cập từ máy chạy. Thử kích thước điện thoại bằng F12 và Ctrl+Shift+M. Giấy phép có trong vendor/NOTICE.md và vendor/licenses.

| Tình huống | Cách xử lý |
|---|---|
| Máy không nhận node | Xem DOC_TRUOC.md, thử `where.exe node` và `node -v` |
| Cổng bận | Kiểm tra máy chủ đã chạy. Có thể đặt `$env:PORT='3100'` rồi chạy lại và mở cổng 3100 |
| Muốn trình diễn lại từ đầu | Dùng terminal mới, đặt `$env:DB_PATH='.local/lan-hai/nha.sqlite'` rồi seed và chạy trong cùng terminal. Tệp tài khoản và outbox nằm cạnh DB này |
| Chưa thấy hóa đơn | Chọn đúng kỳ. Xem danh sách còn thiếu, thêm đủ 5 giá và điện nước lần lượt từ kỳ đầu. Nhấn Chạy bù |
| Đổi tháng so với ngày seed | Xem lại kỳ cũ bằng bộ chọn tháng. Để có mẫu mới theo ngày hôm nay, dùng DB ở thư mục mới |
| OCR mờ hoặc sai | Chọn một dòng chữ số, điều chỉnh tương phản, sửa số và xác nhận. Có thể nhập tay |
| Không mở được trình duyệt tự động | Đặt biến NHATRO_BROWSER thành đường dẫn tuyệt đối tới chrome.exe hoặc msedge.exe, chạy lại E2E |

Sao lưu khi đã dừng app. Chép tệp .local/nha.sqlite và các tệp cùng tên có hậu tố nếu còn sang thư mục riêng có ngày, giữ thông tin đăng nhập ở chỗ an toàn. Để phục hồi, làm việc trên bản sao trong thư mục mới, đặt DB_PATH trỏ tới bản sao, chạy app rồi kiểm tra số phòng, kỳ và công nợ. Không ghi đè bản duy nhất. Không đồng bộ DB, thư, ảnh riêng hay khóa truy cập lên GitHub.

## Bàn giao mã nguồn

S08 còn chờ quyền công bố. Chưa có URL kho được xác minh. Chỉ thực hiện khi được phép đăng lên đúng kho. Trong VS Code mở Source Control, chọn Initialize Repository nếu chưa có Git. Rà từng mục Changes, giữ .gitignore và .gitattributes, không thêm .local, tệp thư hoặc bí mật. Giữ kit, vendor và giấy phép. Commit rồi dùng Publish to GitHub, chọn kho riêng và cấp quyền xem cho giảng viên. Nếu dùng Git trên bản sạch chưa có remote, tạo kho trống và thay URL bên dưới trước khi chạy.

```powershell
git init
git add .
git status --short
git diff --cached --stat
git commit -m "Hoàn thiện đồ án Nhà Mình"
git branch -M main
git remote add origin <URL-kho-da-duoc-duyet>
git push -u origin main
```

Dừng trước commit nếu thấy dữ liệu riêng. Rà quyền truy cập từ tài khoản được mời, tải bản sạch và lặp quy trình khởi động. Không thay remote hiện có.

## Đọc và trình bày

- [Kịch bản demo 8–10 phút](docs/DEMO.md) và [đối chiếu 38 mã](docs/DOI_CHIEU.md)
- [Phân tích và quyền](docs/PHAN_TICH.md), [ERD ngoại tuyến](docs/ERD.html), [từ điển dữ liệu](docs/ERD.md), [AI](docs/AI.md)
- [Báo cáo](docs/BAO_CAO.md), [thuyết trình](docs/THUYET_TRINH.md), [vấn đáp](docs/VAN_DAP.md), [nhật ký](TIEN_DO.md)
