# Bài Test Lập Trình Web — Node.js / Express

## 📋 Mục Lục

- [Cài Đặt & Khởi Chạy](#cài-đặt--khởi-chạy)
- [Cấu Trúc Thư Mục](#cấu-trúc-thư-mục)
- [Question 1: RESTful API — Quản Lý Đơn Hàng](#question-1-restful-api--quản-lý-đơn-hàng)
- [Question 2: Analytics Report — Tổng Hợp Dữ Liệu Song Song](#question-2-analytics-report--tổng-hợp-dữ-liệu-song-song)
- [Question 3: Notification Service — Hệ Thống Gửi Thông Báo](#question-3-notification-service--hệ-thống-gửi-thông-báo)

---

## Cài Đặt & Khởi Chạy

```bash
# Cài đặt dependencies
npm install

# Chạy server
npm start

# Hoặc chạy ở chế độ dev (tự reload khi thay đổi code)
npm run dev
```

Server chạy tại: `http://localhost:3000`

---

## Cấu Trúc Thư Mục

```
├── app.js                          # Entry point — khởi tạo Express, mount routes
├── package.json
│
├── controllers/                    # Xử lý HTTP request/response
│   ├── orderController.js          # Q1: Controller đơn hàng
│   ├── reportController.js         # Q2: Controller báo cáo
│   └── notificationController.js   # Q3: Controller thông báo
│
├── services/                       # Business logic
│   ├── orderService.js             # Q1: Logic tạo/đọc đơn hàng
│   ├── reportService.js            # Q2: Tổng hợp dữ liệu song song
│   ├── notificationService.js      # Q3: Queue processor + retry logic
│   ├── emailService.js             # Q3: Gửi email (giả lập)
│   └── logService.js               # Q3: Ghi log bất đồng bộ
│
├── routes/                         # Định nghĩa routes
│   ├── orderRoutes.js              # Q1: Routes đơn hàng
│   ├── reportRoutes.js             # Q2: Routes báo cáo
│   ├── mockExternalRoutes.js       # Q2: API giả lập bên ngoài
│   └── notificationRoutes.js       # Q3: Routes thông báo
│
├── validators/                     # Validation logic
│   └── orderValidator.js           # Q1: Validate dữ liệu đơn hàng
│
├── data/                           # Dữ liệu / Mock database
│   ├── ordersDb.js                 # Q1: In-memory DB đơn hàng
│   └── usersDb.js                  # Q2: Mock dữ liệu người dùng
│
├── docs/                           # Tài liệu
│   └── architecture.md             # Q3: Kiến trúc hệ thống thông báo
│
└── logs/                           # Thư mục log (tự động tạo)
    └── notifications.log           # Q3: Log kết quả gửi thông báo
```

---

## Question 1: RESTful API — Quản Lý Đơn Hàng

### Mô tả

Thiết kế RESTful API endpoint `/api/orders` cho phép tạo đơn hàng mới. Mỗi đơn hàng gồm `user_id`, `items` (mảng sản phẩm), và `note` (tuỳ chọn).

### Endpoints

| Method | URL | Mô tả | HTTP Code |
|--------|-----|--------|-----------|
| `POST` | `/api/orders` | Tạo đơn hàng mới | `201` Created |
| `GET` | `/api/orders` | Lấy danh sách tất cả đơn hàng | `200` OK |
| `GET` | `/api/orders/:id` | Lấy đơn hàng theo ID | `200` OK / `404` Not Found |

### Ví dụ

**Tạo đơn hàng (thành công):**

```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": 1,
    "items": [
      { "product_id": 101, "quantity": 2 },
      { "product_id": 102, "quantity": 1 }
    ],
    "note": "Giao hàng nhanh"
  }'
```

**Response (201 Created):**

```json
{
  "success": true,
  "message": "Order created successfully",
  "data": {
    "id": 1,
    "user_id": 1,
    "items": [
      { "product_id": 101, "quantity": 2 },
      { "product_id": 102, "quantity": 1 }
    ],
    "note": "Giao hàng nhanh",
    "status": "pending",
    "created_at": "2026-02-25T07:25:02.207Z"
  }
}
```

**Tạo đơn hàng (lỗi validation):**

```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{ "items": [{ "product_id": 101, "quantity": 2 }] }'
```

**Response (400 Bad Request):**

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": ["user_id is required"]
}
```

### Luồng hoạt động 

```
Request → Route → Controller → Service → Validator + Database
                                  ↓
                              Response
```

- **Controller** (`orderController.js`): Nhận request, gọi service, trả response với HTTP code phù hợp
- **Service** (`orderService.js`): Logic việc đặt hàng đồng thời validate dữ liệu rồi lưu vào Database
- **Validator** (`orderValidator.js`): Kiểm tra từng trường dữ liệu, trả về danh sách lỗi chi tiết
- **Database** (`ordersDb.js`): lưu dữ liệu hợp lệ vào cơ sở dữ liệu

---

## Question 2: Analytics Report — Tổng Hợp Dữ Liệu Song Song

### Mô tả

Xây dựng endpoint `/api/report` tổng hợp dữ liệu từ 2 nguồn:
1. **Local Database**: Thông tin user (id, name, last_login)
2. **External API**: Thống kê hoạt động (activity_count) — có delay ngẫu nhiên 2–5 giây

**Cốt lõi trong `reportService.js`:**

```javascript
// Gọi TẤT CẢ external API cùng lúc
const externalStatsPromises = users.map(user => fetchExternalStats(user.id));
const externalStatsResults = await Promise.all(externalStatsPromises);
```

### Xử lý lỗi & Timeout

- **AbortController**: Mỗi request có timeout 6 giây — nếu external API quá chậm, request tự huỷ
- **Graceful degradation**: Nếu external API fail cho 1 user, vẫn trả về local data với `activity_count: null`

### Mock External API

Đã implement tại `GET /mock/external/:userId` với delay ngẫu nhiên 2–5 giây:

```javascript
const delay = Math.floor(Math.random() * 3000) + 2000; // 2000–5000ms
await new Promise(r => setTimeout(r, delay));
```

**Response (200 OK):**

```json
{
  "success": true,
  "message": "Analytics report generated successfully",
  "report": [
    {
      "id": 1,
      "name": "Alice",
      "last_login": "2025-10-10",
      "activity_count": 42,
      "external_data_available": true
    },
    {
      "id": 2,
      "name": "Bob",
      "last_login": "2025-10-11",
      "activity_count": 31,
      "external_data_available": true
    },
    {
      "id": 3,
      "name": "Charlie",
      "last_login": "2025-10-12",
      "activity_count": 17,
      "external_data_available": true
    }
  ],
  "metadata": {
    "total_users": 3,
    "successful_external_calls": 3,
    "failed_external_calls": 0,
    "response_time_ms": 4812,
    "note": "External API calls are made in parallel using Promise.all"
  }
}
```
---

## Question 3: Notification Service — Hệ Thống Gửi Thông Báo


Thiết kế hệ thống gửi thông báo cập nhật trạng thái đơn hàng qua email, có khả năng xử lý lượng lớn yêu cầu đồng thời (10.000+ thông báo/phút).

### Endpoints

| Method | URL | Mô tả | HTTP Code |
|--------|-----|--------|-----------|
| `POST` | `/api/notifications/send` | Gửi thông báo vào hàng đợi | `202` Accepted |
| `GET` | `/api/notifications/status` | Xem trạng thái hàng đợi & log | `200` OK |

### Work Flow

```
┌────────────┐     ┌──────────────┐     ┌──────────────┐     ┌────────────┐
│  API Layer │────▶│  Job Queue   │────▶│ Worker Pool  │────▶│  Email Svc │
└────────────┘     └──────────────┘     │ (50 workers) │     └────────────┘
                                        └──────┬───────┘
                                               │
                                        ┌──────▼───────┐     ┌────────────┐
                                        │ Retry Queue  │     │ Log Service│
                                        │ (exp backoff)│     │ (buffered) │
                                        └──────────────┘     └────────────┘
```

### Các tính năng chính

#### 1. Queue-Based Processing (Xử lý dựa trên hàng đợi)
- API trả về `202 Accepted` ngay lập tức — không chờ gửi email xong
- Jobs được xử lý bất đồng bộ trong Worker Pool

#### 2. Concurrency Control (Kiểm soát đồng thời)
- Tối đa **50 workers** chạy song song (configurable)
- Hàm `processQueue()` hoạt động như scheduler — tự động bổ sung workers khi có slot trống

#### 3. Exponential Backoff Retry (Thử lại với độ trễ tăng dần)
- Tối đa **3 lần thử** cho mỗi thông báo
- Độ trễ tăng dần: **1s → 2s → 4s**
- Jobs thử lại được ưu tiên (đẩy lên đầu hàng đợi)

```javascript
// Exponential backoff
const retryDelay = BASE_DELAY * Math.pow(2, attempt - 1);
// attempt 1: 1000ms, attempt 2: 2000ms, attempt 3: 4000ms
```

#### 4. Async Logging (Ghi log bất đồng bộ)
- Sử dụng **write buffer** — gom log trong bộ nhớ, flush xuống file mỗi 500ms
- Tránh I/O bottleneck khi gửi hàng nghìn thông báo/phút
- Format: JSON Lines (mỗi dòng 1 object JSON)

#### 5. Simulated Email (Email giả lập)
- Gửi email qua `console.log` (dễ dàng thay bằng AWS SES / SendGrid trong production)
- Tỷ lệ lỗi ngẫu nhiên 10% để kiểm thử retry logic

### Ví dụ

**Gửi thông báo:**

```bash
curl -X POST http://localhost:3000/api/notifications/send \
  -H "Content-Type: application/json" \
  -d '{
    "notifications": [
      { "orderId": 1, "email": "alice@example.com", "status": "shipped" },
      { "orderId": 2, "email": "bob@example.com", "status": "delivered" }
    ]
  }'
```

**Response (202 Accepted):**

```json
{
  "success": true,
  "message": "2 notification(s) enqueued for processing",
  "queue": {
    "pending": 0,
    "processing": 2,
    "completed": 0,
    "failed": 0,
    "totalEnqueued": 2,
    "config": {
      "maxConcurrency": 50,
      "maxRetries": 3,
      "baseRetryDelayMs": 1000
    }
  }
}

---
