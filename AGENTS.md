# AGENTS

- Admin writes go through the `admin-api` edge function, which checks the master password or an access key server-side; tables allow only public reads (and public insert on conversion_requests). Why: frontend-only password gave no real protection.
