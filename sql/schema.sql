-- Run once in a fresh Supabase project. An existing questions table stops this script.
begin;

create table public.questions (
  id integer generated always as identity primary key,
  question text not null check (char_length(btrim(question)) between 1 and 280),
  category text not null check (char_length(btrim(category)) between 1 and 40),
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  correct_answer text not null check (char_length(btrim(correct_answer)) between 1 and 120),
  incorrect_answers text[] not null check (
    array_ndims(incorrect_answers) = 1
    and cardinality(incorrect_answers) = 3
    and array_position(incorrect_answers, null) is null
    and not (correct_answer = any(incorrect_answers))
  )
);

-- Only the server's Supabase role should access this table through the Data API.
alter table public.questions enable row level security;
revoke all on public.questions from public, anon, authenticated;
revoke all on sequence public.questions_id_seq from public, anon, authenticated;
grant usage on schema public to service_role;
grant select, insert, update, delete on public.questions to service_role;
grant usage, select on sequence public.questions_id_seq to service_role;
commit;
