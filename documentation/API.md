# LocalConnect REST API Documentation

Base URL: `/api`

All authenticated routes accept either an `HttpOnly` session cookie (`lc_session`) or `Authorization: Bearer <token>`. State-changing cookie-authenticated requests require the `X-Requested-With: XMLHttpRequest` header (or matching `Origin`).

---

## Authentication (`/api/auth`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a `customer` or `provider` account (admin registration blocked). |
| `POST` | `/api/auth/login` | Public | Authenticate with email and password; sets HttpOnly cookie and returns JWT. |
| `POST` | `/api/auth/logout` | Public | Clears the HttpOnly session cookie. |
| `GET` | `/api/auth/me` | Authenticated | Returns current user profile (and provider profile if role is `provider`). |
| `PUT` | `/api/auth/profile` | Authenticated | Update name, phone, and address. |
| `PUT` | `/api/auth/password` | Authenticated | Update password after verifying current password. |
| `GET` | `/api/auth/admin-status` | Public | Reports whether an initial admin account can still be claimed. |
| `POST` | `/api/auth/setup-admin` | Public (one-time) | Atomically creates the initial admin when no admin exists and `ADMIN_PASSWORD` is unset. Permanently locked once claimed. |

---

## Services & Categories (`/api/services`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/services` | Public | List active service categories with live provider counts. |
| `GET` | `/api/services/:id` | Public | Get single service category by ID. |
| `POST` | `/api/services` | Admin | Create a new service category. |
| `PUT` | `/api/services/:id` | Admin | Update service category details or active status. |
| `DELETE` | `/api/services/:id` | Admin | Delete a service category. |

---

## Providers (`/api/providers`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/providers` | Public | Search and filter providers (`search`, `location`, `category`, `minRating`, `minPrice`, `maxPrice`, `verifiedOnly`, `sort`). |
| `GET` | `/api/providers/:id` | Public (Optional Auth) | Get full provider profile, portfolio, reviews, and saved state. |
| `GET` | `/api/providers/me` | Provider | Retrieve authenticated provider's profile. |
| `PUT` | `/api/providers/profile` | Provider | Update bio, skills, service areas, services offered, and working hours (`verificationStatus` is locked). |
| `POST` | `/api/providers/upload-image` | Authenticated | Upload profile photo (`multipart/form-data`, field `image`, JPG/PNG/WEBP max 5 MB). |
| `POST` | `/api/providers/portfolio` | Provider | Upload portfolio photo (`multipart/form-data`, field `image`, max 10 photos). |
| `DELETE` | `/api/providers/portfolio` | Provider | Remove a portfolio photo URL. |
| `GET` | `/api/providers/saved/my` | Customer | Get customer's bookmarked providers. |
| `POST` | `/api/providers/saved/:providerId` | Customer | Toggle saved/unsaved status for a provider. |

---

## Bookings (`/api/bookings`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/bookings/slots` | Public | Get booked time slots for a `providerId` and `bookingDate`. |
| `POST` | `/api/bookings` | Customer | Create a new booking with server-side slot conflict detection and authoritative pricing. |
| `GET` | `/api/bookings/my` | Customer | List the authenticated customer's bookings. |
| `GET` | `/api/bookings/provider` | Provider | List bookings assigned to the authenticated provider. |
| `GET` | `/api/bookings/:id` | Owner / Provider / Admin | Get full booking details. |
| `PATCH` | `/api/bookings/:id/status` | Provider / Admin | Transition status (`accepted`, `rejected`, `in_progress`, `completed`). |
| `PATCH` | `/api/bookings/:id/cancel` | Owner / Provider / Admin | Cancel an eligible (`pending` or `accepted`) booking. |

---

## Provider Verification (`/api/verification`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/verification` | Provider | Submit legal details and upload private supporting document (`multipart/form-data`, field `document`, PDF/JPG/PNG/WEBP max 5 MB). |
| `GET` | `/api/verification/me` | Provider | Get provider's current verification status and history. |
| `GET` | `/api/verification/document/:id` | Owner / Admin | Stream private verification document with strict authorization and path-confinement validation. |

---

## Reviews (`/api/reviews`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/reviews/recent` | Public | Get recent non-hidden genuine reviews. |
| `GET` | `/api/reviews/provider/:id` | Public | Get visible reviews for a specific provider. |
| `GET` | `/api/reviews/my` | Customer | Get reviews authored by the logged-in customer. |
| `POST` | `/api/reviews` | Customer | Submit a 1–5 star review for a completed booking owned by the customer (once per booking). |

---

## Admin Console (`/api/admin`)

All endpoints require `authenticate` and `authorize('admin')`.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/admin/dashboard` | Live platform statistics and category supply/demand breakdown. |
| `GET` | `/api/admin/users` | List users (supports `?role=customer`). |
| `PATCH` | `/api/admin/users/:id/status` | Activate or suspend a user account. |
| `GET` | `/api/admin/providers` | List all providers with booking totals and account state. |
| `GET` | `/api/admin/verifications` | List provider verification requests (`?status=pending`). |
| `PATCH` | `/api/admin/verifications/:id` | Approve or reject (with required reason) a provider verification request. |
| `GET` | `/api/admin/bookings` | Platform-wide bookings list. |
| `GET` | `/api/admin/reviews` | List all reviews for moderation. |
| `PATCH` | `/api/admin/reviews/:id/moderate` | Hide or restore a review and recalculate provider rating. |
| `GET` | `/api/admin/messages` | View inquiries submitted through the Contact page. |

---

## Notifications & Contact (`/api`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/notifications` | Authenticated | Get recent account notifications. |
| `PATCH` | `/api/notifications/:id/read` | Authenticated | Mark a notification as read. |
| `PATCH` | `/api/notifications/read-all` | Authenticated | Mark all notifications as read. |
| `POST` | `/api/contact` | Public | Submit a validated support inquiry (rate-limited). |
