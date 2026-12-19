CREATE TABLE adjustments(
 id INTEGER PRIMARY KEY,
 bill INTEGER NOT NULL UNIQUE REFERENCES bills,
 day TEXT NOT NULL,
 amount INTEGER NOT NULL CHECK(amount>0),
 ledger INTEGER UNIQUE REFERENCES ledger
);
DROP VIEW balances;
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
PRAGMA user_version=2;
