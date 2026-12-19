#!/bin/bash
# Safe, small test traffic for monitoring screenshots (about 300 requests).
#   bash load-test.sh https://your-site
set -u
URL="${1:?usage: load-test.sh <base-url>}"
d() { date -u -d "+$1 days" +%F; }
echo "Sending 200 availability searches..."
for i in $(seq 1 200); do
  curl -s -o /dev/null -w "%{http_code}\n" "$URL/api/availability?hotel_id=$(( (i % 3) + 1 ))&check_in=$(d 30)&check_out=$(d 32)" &
  (( i % 20 == 0 )) && wait
done | sort | uniq -c
wait
echo "Making 10 bookings and 10 deliberate double-booking attempts..."
for i in $(seq 1 10); do
  CI=$(d $((60 + i * 3))); CO=$(d $((62 + i * 3)))
  ROOM=$(curl -s "$URL/api/availability?hotel_id=1&check_in=$CI&check_out=$CO" | jq '.[0].room_id')
  BODY=$(jq -nc --argjson r "$ROOM" --arg ci "$CI" --arg co "$CO" --arg e "load$i-$(date +%s)@example.com" \
    '{room_id:$r,check_in:$ci,check_out:$co,card_number:"4242424242424242",guest:{full_name:"Load Test",email:$e}}')
  a=$(curl -s -o /dev/null -w "%{http_code}" -H 'content-type: application/json' -d "$BODY" "$URL/api/bookings")
  b=$(curl -s -o /dev/null -w "%{http_code}" -H 'content-type: application/json' -d "$BODY" "$URL/api/bookings")
  echo "booking $i: first=$a second=$b (expect 201 then 409)"
done
echo "Sending 20 requests to an unknown path (404s)..."
for i in $(seq 1 20); do curl -s -o /dev/null "$URL/api/does-not-exist"; done
echo "Done. Open CloudWatch > Dashboards > hotel-reservations."
