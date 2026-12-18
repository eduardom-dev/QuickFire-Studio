-- Optional examples. Re-running this file skips questions with the same prompt.
insert into public.questions (question, category, difficulty, correct_answer, incorrect_answers)
select * from (values
  ('What is the capital of Japan?', 'geography', 'easy', 'Tokyo', array['Osaka', 'Kyoto', 'Nagoya']),
  ('Which city sits on both sides of the Bosporus?', 'geography', 'medium', 'Istanbul', array['Athens', 'Lisbon', 'Cairo']),
  ('Which country surrounds Lesotho?', 'geography', 'hard', 'South Africa', array['Kenya', 'Namibia', 'Botswana']),
  ('What planet is known as the Red Planet?', 'science', 'easy', 'Mars', array['Venus', 'Jupiter', 'Mercury']),
  ('What element has the symbol Fe?', 'science', 'medium', 'Iron', array['Fluorine', 'Lead', 'Silver']),
  ('What is the SI unit of electric capacitance?', 'science', 'hard', 'Farad', array['Ohm', 'Weber', 'Tesla']),
  ('Which HTML element creates a link?', 'technology', 'easy', '<a>', array['<p>', '<h1>', '<div>']),
  ('How many bits make up one byte?', 'technology', 'medium', '8', array['4', '16', '32']),
  ('What decimal number does hexadecimal 2F represent?', 'technology', 'hard', '47', array['31', '42', '48'])
) as sample(prompt, topic, level, answer, other_answers)
where not exists (select 1 from public.questions where question = sample.prompt);
