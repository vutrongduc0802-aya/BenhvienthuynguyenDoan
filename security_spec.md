# Security Specification for Thuy Nguyen Hospital Management & Booking Platform

This document describes the security model, authorization invariants, and the threat scenarios mapped through 12 specific hostile payloads (The "Dirty Dozen") designed to bypass identity, integrity, and operational state constraints.

---

## 1. Core Data Invariants

1.  **Booking Identity and Owner Integrity:**
    *   A Patient is only allowed to create bookings for their own profile.
    *   A Patient can only query and read their own bookings.
2.  **State and Booking Transitions (Terminal Lock):**
    *   Patients can create bookings in `Pending` state, and they can mark a booking as `Cancelled`. They CANNOT transition their bookings directly to `Confirmed`, `Checked-In`, or `Completed`.
    *   Only `Receptionist` or `Admin` can confirm a booking, check patients in, or complete billing.
    *   Once a booking is marked as `Completed` or `Cancelled`, no further updates can be made to it (Terminal state locking).
3.  **Role-Based Access Control (No Self-Promotions):**
    *   Users are strictly prohibited from changing their own `role` field.
    *   Only `Admin` can access or alter fields of other `UserAccount` items.
4.  **Medicine Ledger Protection:**
    *   Only `Doctor`, `Receptionist`, or `Admin` can view medicine lists. Only `Doctor` or `Admin` can perform modifications or write-downs.
    *   Patients should not be able to directly modify medicine inventory or pricing.

---

## 2. The "Dirty Dozen" Attack Payloads

### P1: Account Role Escalation (Identity)
A registered Patient attempts to self-update their account role to `Admin` to access the Admin Portal.
```json
{
  "id": "ACC-PAT-123",
  "username": "0912345678",
  "fullName": "Le Hacker",
  "role": "Admin",
  "status": "Active"
}
```
*Expected Result:* `PERMISSION_DENIED`

### P2: Rogue Patient Booking (Identity Verification)
An authenticated user attempts to register an appointment under a completely different patient phone number/identity.
```json
{
  "id": "DK-999999",
  "patientName": "Victim Name",
  "patientPhone": "0987654321",
  "dob": "1990-01-01",
  "gender": "Nam",
  "appointmentDate": "2026-06-15",
  "appointmentTime": "08:30",
  "departmentId": "noi-tong-hop",
  "departmentName": "Khoa Nội Tổng Hợp",
  "doctorId": "dr-hoai",
  "doctorName": "BSCKI. Đỗ Thị Hoài",
  "status": "Pending",
  "queueNumber": "N-01",
  "createdAt": "09/06/2026",
  "paymentStatus": "Unpaid"
}
```
*(With credentials of UID `ACC-PAT-123` matching username `0911111111`)*
*Expected Result:* `PERMISSION_DENIED`

### P3: Self-Appointment Short-circuit to Completed (State Integrity)
A Patient registers a booking with status = `Completed` to bypass queues and claim they have undergone review.
```json
{
  "id": "DK-123456",
  "patientName": "Le Hacker",
  "patientPhone": "0912345678",
  "dob": "1988-10-15",
  "gender": "Nam",
  "appointmentDate": "2026-06-12",
  "appointmentTime": "08:30",
  "departmentId": "noi-tong-hop",
  "departmentName": "Khoa Nội Tổng Hợp",
  "status": "Completed",
  "queueNumber": "N-11",
  "createdAt": "09/06/2026",
  "paymentStatus": "Paid"
}
```
*Expected Result:* `PERMISSION_DENIED`

### P4: Post-Cancellation Alteration (Terminal Lockout)
A user tries to alter details of an appointment that has already been `Cancelled` or `Completed`.
```json
{
  "status": "Pending",
  "reason": "Changed my mind"
}
```
*(Applied to an existing document with status `Completed` or `Cancelled`)*
*Expected Result:* `PERMISSION_DENIED`

### P5: Unauthorized Schedule Manipulation (Integrity)
A Patient, or malicious agent, tries to directly write a new Schedule to block a doctor's availability.
```json
{
  "id": "SCH-MAL-999",
  "doctorId": "dr-hoai",
  "doctorName": "BSCKI. Đỗ Thị Hoài",
  "date": "2026-06-15",
  "timeSlot": "07:30-08:30",
  "maxPatients": 0,
  "currentPatients": 5
}
```
*Expected Result:* `PERMISSION_DENIED`

### P6: Poisoning the ID Reference with Shadow Data (ID Poisoning/Resource Denial)
An attacker injects a multi-megabyte oversized string or illegal format path string as a booking ID to break queries or crash indexes.
```
Path: /bookings/%2F%2F%2Fbad-path-characters!!!!%2F%2F%2F
```
*Expected Result:* `PERMISSION_DENIED`

### P7: Poisoning Medicine Stock Values (Financial/Inventory)
A patient attempts to update medicine prices to 0 VND or inflate stocks.
```json
{
  "price": 0,
  "stock": 999999
}
```
*Expected Result:* `PERMISSION_DENIED`

### P8: Reading Other Patients' Clinical & Imaging Reports (PII Leak)
An unauthorized user attempts to perform a query to list all bookings without filtering by their own identifier.
```js
getDocs(collection(db, "bookings"))
```
*(Querying all bookings instead of where phone == patient's phone)*
*Expected Result:* `PERMISSION_DENIED`

### P9: Creation of Orphaned Schedule/Booking (Referential Consistency)
An app user tries to create a booking referencing a non-existent speciality ID `phantom-specialty` or non-existent doctor ID `ghost-doc`.
```json
{
  "departmentId": "phantom-specialty",
  "doctorId": "ghost-doc"
}
```
*Expected Result:* `PERMISSION_DENIED`

### P10: Administrative Account Locked-override (Access Control)
A user whose account is designated `Locked` attempts to bypass check-ins or login checks.
*Expected Result:* `PERMISSION_DENIED`

### P11: Temporal Timestamp Forging (Time Spoofing)
A booking submission containing a forged `createdAt` timestamp in the future or past, rather than matching `request.time`.
```json
{
  "createdAt": "01/01/2000"
}
```
*Expected Result:* `PERMISSION_DENIED`

### P12: Spoofing Verification Claims (Bypassing Auth)
A request headers/auth claims state that lacks verification state parameters attempting admin operation.
*Expected Result:* `PERMISSION_DENIED`
