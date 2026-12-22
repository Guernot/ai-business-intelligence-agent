PRAGMA foreign_keys = ON;
CREATE TABLE account (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, region TEXT NOT NULL
) STRICT;
CREATE TABLE finance (
 month INTEGER NOT NULL CHECK(month BETWEEN 1 AND 12), region TEXT NOT NULL, product TEXT NOT NULL,
 revenue_cents INTEGER, plan_revenue_cents INTEGER NOT NULL, prior_revenue_cents INTEGER NOT NULL,
 cogs_cents INTEGER, plan_cogs_cents INTEGER NOT NULL, opex_cents INTEGER, plan_opex_cents INTEGER NOT NULL,
 bookings_cents INTEGER, plan_bookings_cents INTEGER NOT NULL, prior_bookings_cents INTEGER NOT NULL,
 forecast_revenue_cents INTEGER, forecast_cogs_cents INTEGER, forecast_opex_cents INTEGER, forecast_bookings_cents INTEGER,
 PRIMARY KEY(month, region, product),
 CHECK((month<=11 AND revenue_cents IS NOT NULL AND cogs_cents IS NOT NULL AND opex_cents IS NOT NULL AND bookings_cents IS NOT NULL AND forecast_revenue_cents IS NULL AND forecast_cogs_cents IS NULL AND forecast_opex_cents IS NULL AND forecast_bookings_cents IS NULL) OR
 (month=12 AND revenue_cents IS NULL AND cogs_cents IS NULL AND opex_cents IS NULL AND bookings_cents IS NULL AND forecast_revenue_cents IS NOT NULL AND forecast_cogs_cents IS NOT NULL AND forecast_opex_cents IS NOT NULL AND forecast_bookings_cents IS NOT NULL))
) STRICT;
CREATE TABLE booking (
 id TEXT PRIMARY KEY, month INTEGER NOT NULL CHECK(month BETWEEN 1 AND 11), region TEXT NOT NULL, product TEXT NOT NULL,
 account_id TEXT NOT NULL REFERENCES account(id), account TEXT NOT NULL, amount_cents INTEGER NOT NULL CHECK(amount_cents>=0)
) STRICT;
CREATE TABLE opportunity (
 id TEXT PRIMARY KEY, account TEXT NOT NULL, account_id TEXT NOT NULL REFERENCES account(id), region TEXT NOT NULL, product TEXT NOT NULL,
 stage TEXT NOT NULL CHECK(stage IN ('Discovery','Qualification','Proposal','Negotiation')), category TEXT NOT NULL,
 probability INTEGER NOT NULL CHECK(probability BETWEEN 0 AND 100), amount_cents INTEGER NOT NULL CHECK(amount_cents>0),
 close_date TEXT NOT NULL, last_activity TEXT NOT NULL, slips INTEGER NOT NULL CHECK(slips>=0)
) STRICT;
CREATE INDEX booking_scope ON booking(region,product,month);
CREATE INDEX opportunity_scope ON opportunity(region,product,close_date);
