-- Run separately after enabling the Supabase pg_cron extension.
-- Schedule under the trusted database owner, not an anonymous application user.
select cron.schedule('clover-expire-holds','* * * * *','select public.clover_expire();');
