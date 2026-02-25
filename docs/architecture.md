# Notification Service — System Architecture

## Overview

A queue-based notification service designed to handle **high concurrency** (10k+ notifications/min) with fault tolerance and retry logic.

## Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────┐
│                        API Gateway / Express                         │
│                                                                      │
│  POST /api/notifications/send ───▶ Enqueue jobs                     │
│  GET  /api/notifications/status ──▶ View queue stats & logs         │
└───────────────────────┬──────────────────────────────────────────────┘
                        │
                        ▼
┌──────────────────────────────────────────────────────────────────────┐
│                         Job Queue (In-Memory)                        │
│                                                                      │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐               │
│  │  Job 1  │  │  Job 2  │  │  Job 3  │  │  Job N  │  ...           │
│  └─────────┘  └─────────┘  └─────────┘  └─────────┘               │
│                                                                      │
│  Max Queue Size: Unlimited (in-memory)                               │
│  Priority: Retry jobs are placed at front of queue                   │
└───────────────────────┬──────────────────────────────────────────────┘
                        │
                        ▼
┌──────────────────────────────────────────────────────────────────────┐
│                    Worker Pool (Concurrent Processing)               │
│                                                                      │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐       ┌──────────┐      │
│  │ Worker 1 │  │ Worker 2 │  │ Worker 3 │  ...  │Worker 50 │      │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘       └────┬─────┘      │
│       │              │              │                   │            │
│  Concurrency Limit: 50 simultaneous workers                         │
└───────┬──────────────┬──────────────┬───────────────────┬───────────┘
        │              │              │                   │
        ▼              ▼              ▼                   ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────────────────────────┐
│ Email Service│  │ Retry Queue  │  │           Log Service            │
│  (Simulated) │  │              │  │                                  │
│              │  │ Exp. Backoff │  │  Buffered writes (500ms flush)   │
│ - Send email │  │ 1s → 2s → 4s│  │  Non-blocking file I/O           │
│ - Random fail│  │ Max 3 retries│  │  JSON Lines format               │
└──────────────┘  └──────────────┘  └──────────────────────────────────┘
```

## Key Design Decisions

### 1. Queue-Based Processing
- **Why**: Decouples request handling from email sending. The API returns `202 Accepted` immediately while jobs are processed asynchronously.
- **Benefit**: The API can accept 10k+ requests/min without blocking because it only enqueues jobs.

### 2. Concurrency Control (Worker Pool)
- **Why**: Unlimited parallelism would overwhelm the email service / SMTP server.
- **Implementation**: A configurable `MAX_CONCURRENCY` (default: 50) limits simultaneous email sends.
- **How it works**: The `processQueue()` function acts as a scheduler — it starts new workers whenever capacity is available.

### 3. Exponential Backoff Retry
- **Why**: Transient failures (network issues, SMTP throttling) are common at scale.
- **Implementation**: Failed jobs retry up to 3 times with delays of 1s → 2s → 4s.
- **Priority**: Retry jobs go to the **front** of the queue to avoid starvation.

### 4. Async Logging with Write Buffer
- **Why**: Writing to disk on every notification would create I/O bottleneck at 10k/min.
- **Implementation**: Log entries are buffered in memory and flushed to disk every 500ms.
- **Format**: JSON Lines (one JSON object per line) for easy parsing and analysis.

### 5. Graceful Degradation
- **Why**: One failed notification should not crash the entire service.
- **Implementation**: Each job is independently try/caught. Permanent failures are logged but don't stop queue processing.

## Scalability Considerations

| Concern | Current Solution | Production Upgrade |
|---------|-----------------|-------------------|
| Queue storage | In-memory array | Redis / RabbitMQ / SQS |
| Email sending | Console simulation | AWS SES / SendGrid / Mailgun |
| Logging | File-based (buffered) | ELK Stack / CloudWatch |
| Concurrency | Single-process workers | Multiple Node.js processes / K8s pods |
| Persistence | Lost on restart | Persistent queue (Redis/DB) |
| Monitoring | Status endpoint | Prometheus + Grafana dashboards |

## Flow for a Single Notification

```
1. API receives POST /api/notifications/send
2. Request validated → jobs created → enqueued
3. API returns 202 Accepted with queue status
4. Worker picks up job from queue
5. Worker calls emailService.sendEmail()
   ├─ Success → Log success → Mark completed
   └─ Failure → Check retry count
       ├─ Retries remaining → Schedule retry with backoff
       └─ No retries left → Log permanent failure
6. Worker slot freed → processQueue() fills it with next job
```
