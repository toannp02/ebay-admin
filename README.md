# Shopii · EBay_Admin

Shopii là dự án sàn thương mại điện tử gồm giao diện mua hàng, cổng người bán, dashboard quản trị và REST API. Frontend dùng React 18, Redux Toolkit, Material UI và Tailwind CSS. Backend dùng Express, MongoDB, Mongoose và Socket.IO.

## Hình ảnh giao diện

![Trang chủ Shopii với thanh tìm kiếm, banner và các danh mục mua sắm](docs/screenshots/shopii-home.webp)

<details>
<summary>Xem cổng người bán và dashboard quản trị</summary>

Hai dashboard được chụp với dữ liệu minh họa.

### Cổng người bán

![Cổng người bán Shopii với số liệu bán hàng và biểu đồ doanh thu theo ngày](docs/screenshots/shopii-seller.webp)

### Quản trị

![Dashboard quản trị với số liệu tổng quan, xu hướng doanh thu và trạng thái đơn hàng](docs/screenshots/shopii-admin.webp)

</details>

## Chức năng hiện có

| Khu vực | Chức năng |
| --- | --- |
| Mua hàng | Tìm kiếm có gợi ý, lọc theo danh mục, sắp xếp sản phẩm, xem chi tiết sau khi đăng nhập, quản lý giỏ hàng, địa chỉ, voucher và đặt đơn. |
| Tài khoản | Xem lịch sử đơn hàng, viết đánh giá, gửi yêu cầu trả hàng hoặc khiếu nại và trao đổi qua chat. Liên kết **Shop** và **Your account** ở footer dẫn đến danh mục và các trang tài khoản tương ứng. |
| Người bán | Đăng ký cửa hàng, quản lý sản phẩm, tồn kho, đơn hàng và vận chuyển, xử lý yêu cầu trả hàng, khiếu nại và theo dõi báo cáo bán hàng. |
| Quản trị | Xem số liệu tổng quan, quản lý người dùng, cửa hàng, sản phẩm, danh mục, đơn hàng, voucher, trả hàng, khiếu nại và đánh giá theo quyền được cấp. |

Giao diện thanh toán hỗ trợ **PayOS** và **thanh toán khi nhận hàng (COD)**. Backend có luồng VietQR và tác vụ kiểm tra giao dịch đang chờ mỗi 5 phút. Khung đăng ký nhận tin ở footer là giao diện mẫu.

## Chạy trên máy local

Cần Node.js, npm và MongoDB. Các lệnh dưới đây được đối chiếu với môi trường Node.js 22.

### 1. Backend

Tạo tệp `backend/.env` với cấu hình cơ bản sau. Thay giá trị `JWT_SECRET` bằng chuỗi ngẫu nhiên dành riêng cho môi trường của bạn.

```dotenv
MONGO_URI=mongodb://localhost:27017
JWT_SECRET=replace-with-a-random-value
PORT=9999
CLIENT_URL=http://localhost:3000
```

Backend chọn database `ebay_admin` trong mã nguồn, kể cả khi bỏ tên database khỏi URI. Khởi động MongoDB, sau đó chạy các lệnh sau từ thư mục dự án.

```sh
cd backend
npm install
npm run dev
```

API chạy tại `http://localhost:9999/api`. Dùng `npm start` nếu muốn chạy backend bằng Node trực tiếp.

### 2. Frontend

Mở terminal thứ hai ở thư mục dự án và chạy các lệnh sau.

```sh
cd frontend
npm install
npm start
```

Mở [Shopii trên localhost](http://localhost:3000/). Khi chạy với cổng mặc định, hãy để `REACT_APP_API_URL` trống hoặc bỏ biến này để các client dùng URL local tương ứng. Một số client frontend tự thêm tiền tố `/api`, các client khác nhận URL đã có tiền tố. Nếu triển khai ở địa chỉ khác, cần thống nhất cách cấu hình URL giữa các client trước khi build.

| Đường dẫn | Khu vực |
| --- | --- |
| `/` | Trang chủ và danh mục sản phẩm |
| `/signup`, `/signin` | Đăng ký và đăng nhập |
| `/cart`, `/order-history` | Giỏ hàng và đơn hàng của tôi |
| `/checkout`, `/payment` | Xác nhận đơn và chọn phương thức thanh toán |
| `/store-registration`, `/overview` | Đăng ký cửa hàng và dashboard người bán |
| `/admin` | Dashboard quản trị |

## Dữ liệu mẫu

Thư mục [`db/`](db/) chứa 20 tệp MongoDB Extended JSON. Các số dưới đây là số bản ghi **trong repo**. Khi chạy ứng dụng, dữ liệu được đọc từ MongoDB đang kết nối.

| Dữ liệu | Số bản ghi |
| --- | ---: |
| Danh mục (Electronics, Clothing, Home & Kitchen) | 3 |
| Sản phẩm | 5 |
| Tài khoản (1 buyer, 1 seller, 2 admin) | 4 |
| Cửa hàng | 1 |
| Đơn hàng / dòng sản phẩm trong đơn | 61 / 71 |
| Voucher | 2 |

Nếu cần dữ liệu để thử giao diện, có thể nhập bộ mẫu vào database local `ebay_admin` còn trống. Chạy đoạn PowerShell sau tại thư mục dự án với `mongosh` đã được cài đặt. Tiền tố `shopii.` trong tên tệp được bỏ khi đặt tên collection. `EJSON.parse` giữ kiểu ObjectId và ngày tháng của dữ liệu mẫu.

```powershell
$loadSamples = @'
const fs = require('fs');
for (const file of fs.readdirSync('db').filter(name => /^shopii\..+\.json$/.test(name))) {
  const collection = file.slice('shopii.'.length, -'.json'.length);
  const documents = EJSON.parse(fs.readFileSync('db/' + file, 'utf8'));
  if (documents.length) db.getCollection(collection).insertMany(documents);
  print(collection + ': ' + documents.length);
}
'@
mongosh 'mongodb://localhost:27017/ebay_admin' --eval $loadSamples
```

Dùng `/signup` để tạo tài khoản mua hàng. Khi thử dashboard quản trị, dùng tài khoản đã được nhóm dự án cấp quyền.

## Phân quyền và xác thực

| Vai trò | Phạm vi |
| --- | --- |
| `buyer` | Mua hàng, thanh toán, đánh giá, trả hàng và khiếu nại |
| `seller` | Quản lý cửa hàng, sản phẩm, kho, đơn hàng và vận chuyển |
| `admin` | Toàn bộ các phân hệ quản trị |
| `monitor` | Xem dữ liệu và báo cáo quản trị ở chế độ chỉ đọc |
| `support` | Người dùng, khiếu nại, đánh giá, trả hàng và voucher theo quyền |
| `finance` | Cửa hàng, đơn hàng, trả hàng, voucher và báo cáo theo quyền |

API bảo vệ sử dụng JWT qua `Authorization: Bearer <token>`. Các vai trò quản trị đăng nhập từ ngoài mạng nội bộ được áp dụng chính sách 2FA bằng TOTP, với tùy chọn ghi nhớ thiết bị tin cậy.

## Cấu hình theo tính năng

Khai báo các biến sau trong `backend/.env` khi dùng tính năng tương ứng.

| Tính năng | Biến cấu hình |
| --- | --- |
| Email hệ thống và quên mật khẩu | `EMAIL_USER`, `EMAIL_PASS` |
| Tải ảnh qua Cloudinary | `CLOUDINARY_URL` |
| Thanh toán PayOS | `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY` |
| Luồng VietQR ở backend | `VIETQR_CLIENT_ID`, `VIETQR_API_KEY`, `BANK_ACCOUNT_NO`, `BANK_ACCOUNT_NAME`, `BANK_ACQ_ID` |
| Callback thanh toán | `BASE_URL` là địa chỉ gốc backend dùng cho callback, `CLIENT_URL` là địa chỉ frontend nhận chuyển hướng |

## API và kiểm tra nhanh

| Endpoint | Chức năng |
| --- | --- |
| `GET /health` | Kiểm tra backend đang phản hồi |
| `GET /api/categories`, `GET /api/products` | Đọc danh mục và sản phẩm công khai |
| `POST /api/register`, `POST /api/login` | Đăng ký và đăng nhập |
| `GET /api/buyers/cart`, `GET /api/buyers/orders` | Giỏ hàng và đơn hàng của người dùng đã xác thực |
| `GET /api/seller/report` | Báo cáo bán hàng |
| `GET /api/admin/report` | Tổng quan quản trị theo quyền |

Sau khi khởi động, kiểm tra phản hồi của backend và danh sách sản phẩm. [Trạng thái backend](http://localhost:9999/health) · [Danh sách sản phẩm](http://localhost:9999/api/products)

Chạy `npm run build` từ `frontend/` để tạo bản production trong `frontend/build/`. Khi phục vụ bản build, cấu hình máy chủ tĩnh trả `index.html` cho các đường dẫn frontend như `/cart` và `/admin`.

## Cấu trúc repository

| Thư mục | Nội dung |
| --- | --- |
| [`frontend/src/`](frontend/src/) | Trang mua hàng, tài khoản, cổng người bán, dashboard quản trị và Redux |
| [`backend/src/routers/`](backend/src/routers/) | Route theo nhóm tài khoản và phân hệ |
| [`backend/src/controllers/`](backend/src/controllers/) | Xử lý nghiệp vụ |
| [`backend/src/models/`](backend/src/models/) | Mô hình MongoDB |
| [`db/`](db/) | Dữ liệu mẫu theo collection |
