-- CineMatch update 4: reactions on sent films, plan times, streaming services. Safe to run more than once.

-- emoji reaction from the person who received the film
alter table public.film_sends add column if not exists reaction text;
alter table public.film_sends drop constraint if exists film_sends_reaction_ok;
alter table public.film_sends add constraint film_sends_reaction_ok check (reaction is null or reaction in ('🔥','😂','😴'));
grant update (handled, reaction) on public.film_sends to authenticated;

-- start time of movie nights and personal plans (for reminders)
alter table public.events add column if not exists starts_at time not null default '20:00';
grant update (winner, title, date, starts_at) on public.events to authenticated;

-- streaming services the user pays for (keys like 'netflix', 'disney')
alter table public.profiles add column if not exists services text[] not null default '{}';
grant update (name, color, genres, hint_done, avatar_url, services) on public.profiles to authenticated;

-- senders get live updates when a friend reacts
alter table public.film_sends replica identity full;
