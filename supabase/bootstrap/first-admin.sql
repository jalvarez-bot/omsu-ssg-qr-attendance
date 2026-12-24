-- Run ONCE in the Supabase SQL Editor, after creating the user in
-- Authentication > Users (email admin@ssg.invalid, "Auto Confirm User" ticked).
-- This links that login to an ADMIN profile. It is not a migration.
insert into public.profiles (id, username, full_name, role)
select id, 'admin', 'SSG Administrator', 'ADMIN'
from auth.users
where email = 'admin@ssg.invalid';
