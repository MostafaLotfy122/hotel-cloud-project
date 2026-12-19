# Case 27 — Global Property Reservation & Dynamic Pricing Engine

ECE4307 Cloud Computing final project · Mostafa Lotfy (221004144) · Shaden Ibrahim (221004600) · Filopater Nabil (221005930)

A hotel group with 200 properties sells rooms 24/7 through web, mobile and OTA partners. This repo is
the working AWS prototype: Client (Nginx), Server (Node.js booking + dynamic pricing API), Database
(RDS PostgreSQL with a no-double-booking constraint), Jump Server, keyless GitHub Actions CI/CD,
Cloudflare Zero-Trust edge, CloudWatch monitoring and a one-command clean-up.

| Deliverable | File |
|---|---|
| Presentation (15 slides) | `deliverables/Case27_Hotel_Reservation_Presentation.pptx` |
| Implementation guide (Word) | `deliverables/Case27_Implementation_Guide.docx` |
| Architecture diagrams | `docs/diagrams/` |
| Cost model (3-year CAPEX vs OPEX) | `docs/cost-estimate.md` |

## Run locally
```bash
# needs Node 20+ and a PostgreSQL with a database called "hotel"
cd app/server && npm ci
DB_HOST=localhost DB_PASSWORD=postgres node src/index.js &
npm test          # 6 smoke tests, including a parallel double-booking race
```

## Deploy order on AWS
The team builds the AWS side **by hand in the console**, following course Labs 1 to 7. The ready-to-paste
IAM policies, bucket policy and dashboard are in `infra/manual/`. The CloudFormation templates in
`infra/cloudformation/` describe the same design as code and are kept for reference.

1. Budget alert and IAM team (Lab 1)
2. VPC, subnets, IGW, NAT, route tables, S3 endpoint, security groups (Labs 3 and 5)
3. S3 buckets, Secrets Manager, RDS PostgreSQL, SSM parameters
4. EC2 roles, Jump/API/Web servers with Docker (Labs 2, 3 and 7)
5. CloudWatch logs, metric filters, alarms, SNS, dashboard
6. GitHub OIDC provider and deploy role; set `AWS_DEPLOY_ROLE_ARN` in GitHub, then push to `main`
7. Cloudflare DNS proxy, TLS Full (strict), WAF, rate limit, bots, origin lock, Access + WARP (see cloudflare/README.md)
8. `scripts/cleanup.sh` after the live demo (removes the by-hand build too)

## API
| Method | Path | Notes |
|---|---|---|
| GET | /health | API + DB status, version |
| GET | /api/hotels | hotels |
| GET | /api/availability?hotel_id&check_in&check_out | free rooms with dynamic price |
| POST | /api/bookings | tokenises the card, 409 on double booking, awards loyalty points |
| GET | /api/loyalty/:email | loyalty balance |
| GET | /api/ota/availability | partner rates, needs `x-partner-key` |
| GET | /api/pricing/events | recent price changes from the revenue engine |
| POST | /api/events/competitor | competitor price event, needs `x-admin-key` |
| DELETE | /api/guests/:email | GDPR erasure, needs `x-admin-key` |
<!-- CI/CD demo -->
