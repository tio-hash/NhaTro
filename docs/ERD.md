# Sơ đồ và từ điển SQLite

Mở [sơ đồ ngoại tuyến](ERD.html) bằng trình duyệt. Chạy lại bằng `node scripts/erd.cjs`. Nguồn là migration server/001.sql và server/002.sql. Mỗi mũi tên đi từ bảng con sang khóa id của bảng cha. PK là khóa chính, FK là khóa ngoại. Dấu ! là NOT NULL hoặc PK. Đối chiếu CHECK, UNIQUE và giá trị mặc định trong DDL dưới từng bảng.

## Tài khoản và thông tin

### users · Tài khoản

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| name | TEXT ! | Tên hoặc mã hiển thị |
| email | TEXT ! | Thư điện tử |
| password | TEXT ! | Salt và khóa dẫn xuất scrypt |
| role | TEXT ! | Vai trò |
| locked | INTEGER | Khóa đăng nhập |

```sql
CREATE TABLE users(id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('admin','owner','tenant')), locked INTEGER DEFAULT 0);
```

### sessions · Phiên

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | TEXT ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| user | INTEGER | FK → users.null · Tài khoản |
| csrf | TEXT ! | Mã chống giả mạo |
| expires | INTEGER ! | Hết hạn theo mili giây Unix |

```sql
CREATE TABLE sessions(id TEXT PRIMARY KEY, user INTEGER REFERENCES users, csrf TEXT NOT NULL, expires INTEGER NOT NULL);
```

### tokens · Mã khôi phục

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | TEXT ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| user | INTEGER | FK → users.null · Tài khoản |
| expires | INTEGER ! | Hết hạn theo mili giây Unix |

```sql
CREATE TABLE tokens(id TEXT PRIMARY KEY, user INTEGER REFERENCES users, expires INTEGER NOT NULL);
```

### audit · Nhật ký

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| user | INTEGER | FK → users.null · Tài khoản |
| at | TEXT ! | Thời gian Việt Nam |
| action | TEXT ! | Thao tác |
| target | TEXT | Mã đối tượng |

```sql
CREATE TABLE audit(id INTEGER PRIMARY KEY, user INTEGER REFERENCES users, at TEXT NOT NULL, action TEXT NOT NULL, target TEXT);
```

### notices · Hộp thư

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| user | INTEGER ! | FK → users.null · Tài khoản |
| at | TEXT | Thời gian Việt Nam |
| detail | TEXT | Nội dung |
| seen | INTEGER | Đã đọc |
| tag | TEXT | Mốc chống gửi lặp |

```sql
CREATE TABLE notices(id INTEGER PRIMARY KEY, user INTEGER NOT NULL REFERENCES users, at TEXT, detail TEXT, seen INTEGER DEFAULT 0, tag TEXT, UNIQUE(user,tag));
```

## Không gian cho thuê

### sites · Khu

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| owner | INTEGER ! | FK → users.null · Tài khoản |
| name | TEXT ! | Tên hoặc mã hiển thị |
| address | TEXT ! | Địa chỉ |
| rules | TEXT ! | Nội quy |

```sql
CREATE TABLE sites(id INTEGER PRIMARY KEY, owner INTEGER NOT NULL REFERENCES users, name TEXT NOT NULL, address TEXT NOT NULL, rules TEXT NOT NULL, UNIQUE(owner,name));
```

### buildings · Tòa

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| site | INTEGER ! | FK → sites.null · Khu |
| name | TEXT ! | Tên hoặc mã hiển thị |

```sql
CREATE TABLE buildings(id INTEGER PRIMARY KEY, site INTEGER NOT NULL REFERENCES sites, name TEXT NOT NULL, UNIQUE(site,name));
```

### floors · Tầng

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| building | INTEGER ! | FK → buildings.null · Tòa |
| name | TEXT ! | Tên hoặc mã hiển thị |

```sql
CREATE TABLE floors(id INTEGER PRIMARY KEY, building INTEGER NOT NULL REFERENCES buildings, name TEXT NOT NULL, UNIQUE(building,name));
```

### rooms · Phòng

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| floor | INTEGER ! | FK → floors.null · Tầng |
| name | TEXT ! | Tên hoặc mã hiển thị |
| price | INTEGER | Đơn giá VND |
| area | REAL | Diện tích m² |
| capacity | INTEGER | Số người tối đa |
| amenities | TEXT | Tiện ích |
| since | TEXT ! | Ngày bắt đầu quản lý |

```sql
CREATE TABLE rooms(id INTEGER PRIMARY KEY, floor INTEGER NOT NULL REFERENCES floors, name TEXT NOT NULL, price INTEGER CHECK(price>0), area REAL CHECK(area>0), capacity INTEGER CHECK(capacity>0), amenities TEXT, since TEXT NOT NULL, UNIQUE(floor,name));
```

### repairs · Đợt bảo trì

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| room | INTEGER ! | FK → rooms.null · Phòng |
| start | TEXT ! | Ngày bắt đầu |
| end | TEXT | Ngày kết thúc |

```sql
CREATE TABLE repairs(id INTEGER PRIMARY KEY, room INTEGER NOT NULL REFERENCES rooms ON DELETE CASCADE, start TEXT NOT NULL, end TEXT);
```

### people · Hồ sơ thuê

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| owner | INTEGER ! | FK → users.null · Tài khoản |
| name | TEXT ! | Tên hoặc mã hiển thị |
| phone | TEXT ! | Điện thoại |
| email | TEXT ! | Thư điện tử |
| note | TEXT | Ghi chú |
| user | INTEGER | FK → users.null · Tài khoản |
| invite | TEXT | Băm mã mời |
| expires | INTEGER | Hết hạn theo mili giây Unix |

```sql
CREATE TABLE people(id INTEGER PRIMARY KEY, owner INTEGER NOT NULL REFERENCES users, name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL, note TEXT, user INTEGER REFERENCES users, invite TEXT UNIQUE, expires INTEGER, UNIQUE(owner,user));
```

## Thuê và bàn giao

### leases · Hợp đồng

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| room | INTEGER ! | FK → rooms.null · Phòng |
| start | TEXT ! | Ngày bắt đầu |
| end | TEXT ! | Ngày kết thúc |
| closed | TEXT | Ngày thanh lý |
| rent | INTEGER | Giá thuê đã ký |
| deposit | INTEGER | Cọc nhận |
| bikes | INTEGER | Số xe |

```sql
CREATE TABLE leases(id INTEGER PRIMARY KEY, room INTEGER NOT NULL REFERENCES rooms, start TEXT NOT NULL, end TEXT NOT NULL CHECK(end>=start), closed TEXT, rent INTEGER CHECK(rent>0), deposit INTEGER CHECK(deposit>=0), bikes INTEGER CHECK(bikes>=0));
```

### members · Thành viên

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| lease | INTEGER ! | FK → leases.null · Hợp đồng |
| person | INTEGER ! | FK → people.null · Hồ sơ thuê |

```sql
CREATE TABLE members(id INTEGER PRIMARY KEY, lease INTEGER NOT NULL REFERENCES leases, person INTEGER NOT NULL REFERENCES people, UNIQUE(lease,person));
```

### history · Lịch sử

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| lease | INTEGER ! | FK → leases.null · Hợp đồng |
| day | TEXT | Ngày nghiệp vụ |
| detail | TEXT ! | Nội dung |

```sql
CREATE TABLE history(id INTEGER PRIMARY KEY, lease INTEGER NOT NULL REFERENCES leases, day TEXT, detail TEXT NOT NULL);
```

### deposits · Sổ cọc

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| lease | INTEGER ! | FK → leases.null · Hợp đồng |
| day | TEXT | Ngày nghiệp vụ |
| kind | TEXT | Phân loại |
| amount | INTEGER | Số tiền VND |
| reason | TEXT | Lý do |

```sql
CREATE TABLE deposits(id INTEGER PRIMARY KEY, lease INTEGER NOT NULL REFERENCES leases, day TEXT, kind TEXT, amount INTEGER CHECK(amount>=0), reason TEXT, UNIQUE(lease,kind));
```

### assets · Thiết bị

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| room | INTEGER ! | FK → rooms.null · Phòng |
| name | TEXT | Tên hoặc mã hiển thị |
| qty | INTEGER | Số lượng hoặc hệ số kỳ |
| condition | TEXT | Tình trạng |

```sql
CREATE TABLE assets(id INTEGER PRIMARY KEY, room INTEGER NOT NULL REFERENCES rooms, name TEXT, qty INTEGER CHECK(qty>0), condition TEXT);
```

### handovers · Bàn giao

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| lease | INTEGER ! | FK → leases.null · Hợp đồng |
| asset | INTEGER ! | FK → assets.null · Thiết bị |
| day | TEXT | Ngày nghiệp vụ |
| kind | TEXT | Phân loại |
| qty | INTEGER | Số lượng hoặc hệ số kỳ |
| condition | TEXT | Tình trạng |

```sql
CREATE TABLE handovers(id INTEGER PRIMARY KEY, lease INTEGER NOT NULL REFERENCES leases, asset INTEGER NOT NULL REFERENCES assets, day TEXT, kind TEXT, qty INTEGER, condition TEXT, UNIQUE(lease,asset,kind));
```

## Đo đếm và tài chính

### rates · Bảng giá

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| site | INTEGER ! | FK → sites.null · Khu |
| kind | TEXT ! | Phân loại |
| period | TEXT ! | Tháng YYYY-MM |
| price | INTEGER | Đơn giá VND |
| qty | INTEGER | Số lượng hoặc hệ số kỳ |

```sql
CREATE TABLE rates(id INTEGER PRIMARY KEY, site INTEGER NOT NULL REFERENCES sites, kind TEXT NOT NULL, period TEXT NOT NULL, price INTEGER CHECK(price>=0), qty INTEGER CHECK(qty>=0), UNIQUE(site,kind,period));
```

### meters · Đồng hồ

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| lease | INTEGER ! | FK → leases.null · Hợp đồng |
| kind | TEXT | Phân loại |
| period | TEXT | Tháng YYYY-MM |
| initial | REAL | Chỉ số khởi tạo |

```sql
CREATE TABLE meters(id INTEGER PRIMARY KEY, lease INTEGER NOT NULL REFERENCES leases, kind TEXT CHECK(kind IN ('Điện','Nước')), period TEXT, initial REAL CHECK(initial>=0), UNIQUE(lease,kind,period));
```

### readings · Chỉ số

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| meter | INTEGER ! | FK → meters.null · Đồng hồ |
| period | TEXT ! | Tháng YYYY-MM |
| old | REAL | Số đầu |
| value | REAL | Số cuối |

```sql
CREATE TABLE readings(id INTEGER PRIMARY KEY, meter INTEGER NOT NULL REFERENCES meters, period TEXT NOT NULL, old REAL, value REAL CHECK(value>=old), UNIQUE(meter,period));
```

### bills · Hóa đơn

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| lease | INTEGER ! | FK → leases.null · Hợp đồng |
| period | TEXT ! | Tháng YYYY-MM |
| due | TEXT ! | Hạn trả |
| total | INTEGER ! | Tổng VND |

```sql
CREATE TABLE bills(id INTEGER PRIMARY KEY, lease INTEGER NOT NULL REFERENCES leases, period TEXT NOT NULL, due TEXT NOT NULL, total INTEGER NOT NULL CHECK(total>=0), UNIQUE(lease,period));
```

### lines · Dòng hóa đơn

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| bill | INTEGER ! | FK → bills.null · Hóa đơn |
| kind | TEXT | Phân loại |
| old | REAL | Số đầu |
| value | REAL | Số cuối |
| qty | REAL | Số lượng hoặc hệ số kỳ |
| price | INTEGER | Đơn giá VND |
| amount | INTEGER | Số tiền VND |

```sql
CREATE TABLE lines(id INTEGER PRIMARY KEY, bill INTEGER NOT NULL REFERENCES bills, kind TEXT, old REAL, value REAL, qty REAL, price INTEGER, amount INTEGER CHECK(amount>=0), UNIQUE(bill,kind));
```

### payments · Thanh toán

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| bill | INTEGER ! | FK → bills.null · Hóa đơn |
| user | INTEGER ! | FK → users.null · Tài khoản |
| method | TEXT | Phương thức |
| amount | INTEGER | Số tiền VND |
| status | TEXT | Trạng thái |
| day | TEXT | Ngày nghiệp vụ |
| ref | TEXT ! | Mã chống ghi lặp |

```sql
CREATE TABLE payments(id INTEGER PRIMARY KEY, bill INTEGER NOT NULL REFERENCES bills, user INTEGER NOT NULL REFERENCES users, method TEXT, amount INTEGER CHECK(amount>0), status TEXT CHECK(status IN ('Chờ duyệt','Đã thu','Từ chối')), day TEXT, ref TEXT NOT NULL, UNIQUE(user,ref));
```

### ledger · Thu chi khác

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| site | INTEGER ! | FK → sites.null · Khu |
| day | TEXT ! | Ngày nghiệp vụ |
| kind | TEXT | Phân loại |
| amount | INTEGER | Số tiền VND |
| detail | TEXT ! | Nội dung |

```sql
CREATE TABLE ledger(id INTEGER PRIMARY KEY, site INTEGER NOT NULL REFERENCES sites, day TEXT NOT NULL, kind TEXT CHECK(kind IN ('Thu khác','Chi')), amount INTEGER CHECK(amount>0), detail TEXT NOT NULL);
```

### adjustments · Giảm nghĩa vụ

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| bill | INTEGER ! | FK → bills.null · Hóa đơn |
| day | TEXT ! | Ngày nghiệp vụ |
| amount | INTEGER ! | Số tiền VND |
| ledger | INTEGER | FK → ledger.null · Thu chi khác |

```sql
CREATE TABLE adjustments(
 id INTEGER PRIMARY KEY,
 bill INTEGER NOT NULL UNIQUE REFERENCES bills,
 day TEXT NOT NULL,
 amount INTEGER NOT NULL CHECK(amount>0),
 ledger INTEGER UNIQUE REFERENCES ledger
);
```

## Vận hành và tìm phòng

### issues · Sự cố

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| lease | INTEGER ! | FK → leases.null · Hợp đồng |
| user | INTEGER ! | FK → users.null · Tài khoản |
| detail | TEXT | Nội dung |
| status | TEXT | Trạng thái |

```sql
CREATE TABLE issues(id INTEGER PRIMARY KEY, lease INTEGER NOT NULL REFERENCES leases, user INTEGER NOT NULL REFERENCES users, detail TEXT, status TEXT);
```

### steps · Tiến độ

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| issue | INTEGER ! | FK → issues.null · Sự cố |
| day | TEXT | Ngày nghiệp vụ |
| detail | TEXT | Nội dung |

```sql
CREATE TABLE steps(id INTEGER PRIMARY KEY, issue INTEGER NOT NULL REFERENCES issues, day TEXT, detail TEXT);
```

### listings · Tin đăng

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| room | INTEGER ! | FK → rooms.null · Phòng |
| detail | TEXT | Nội dung |
| visible | INTEGER | Hiển thị công khai |

```sql
CREATE TABLE listings(id INTEGER PRIMARY KEY, room INTEGER UNIQUE NOT NULL REFERENCES rooms, detail TEXT, visible INTEGER);
```

### appointments · Lịch xem

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id (PK) | INTEGER ! | Khóa chính, bản băm đối với phiên và mã khôi phục |
| listing | INTEGER ! | FK → listings.null · Tin đăng |
| name | TEXT | Tên hoặc mã hiển thị |
| phone | TEXT | Điện thoại |
| slot | TEXT ! | Giờ hẹn |
| secret | TEXT | Băm mã quản lý lịch |
| status | TEXT | Trạng thái |

```sql
CREATE TABLE appointments(id INTEGER PRIMARY KEY, listing INTEGER NOT NULL REFERENCES listings, name TEXT, phone TEXT, slot TEXT NOT NULL, secret TEXT UNIQUE, status TEXT);
```

## Chỉ mục tường minh và khung nhìn

units nối phòng qua tầng, tòa và khu để lấy chủ. balances trừ điều chỉnh khỏi tổng gốc, đối chiếu số đã thu để tách dư nợ, thu vượt và phần còn phải hoàn. Hai khung nhìn không lưu thêm bản sao.

```sql
CREATE INDEX lease_room ON leases(room,start,end);
CREATE INDEX cash_day ON ledger(site,day);
CREATE INDEX inbox ON notices(user,id);
CREATE UNIQUE INDEX reservation ON appointments(listing,slot) WHERE status IN ('Chờ duyệt','Đã duyệt');
CREATE VIEW units AS SELECT r.*,f.building,b.site,s.owner FROM rooms r JOIN floors f ON f.id=r.floor JOIN buildings b ON b.id=f.building JOIN sites s ON s.id=b.site;
CREATE VIEW balances AS
WITH net AS (
 SELECT b.id,b.lease,b.period,b.due,b.total original,
        coalesce(a.amount,0) reduction,b.total-coalesce(a.amount,0) total,
        coalesce((SELECT sum(p.amount) FROM payments p WHERE p.bill=b.id AND p.status='Đã thu'),0) paid,
        g.day refunded
 FROM bills b LEFT JOIN adjustments a ON a.bill=b.id LEFT JOIN ledger g ON g.id=a.ledger
)
SELECT *,max(total-paid,0) debt,max(paid-total,0) excess,
 CASE WHEN refunded IS NULL THEN max(paid-total,0) ELSE 0 END refund FROM net;
```
