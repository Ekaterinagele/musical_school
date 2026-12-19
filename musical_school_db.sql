--
-- PostgreSQL database dump
--

\restrict ApIcaMUHtvjnEnjl9bFpDf13lPsqVWSsMgp7PNYZv7LoJdgaTpOdkoxLqFoTUf8

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

-- Started on 2026-12-19 14:00:25

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- TOC entry 887 (class 1247 OID 17113)
-- Name: enum_instrument_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.enum_instrument_status AS ENUM (
    'В наличии',
    'В аренде',
    'На ремонте'
);


--
-- TOC entry 890 (class 1247 OID 17130)
-- Name: enum_user_role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.enum_user_role AS ENUM (
    'Администратор',
    'Преподаватель',
    'Ученик'
);


--
-- TOC entry 866 (class 1247 OID 16994)
-- Name: instrument_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.instrument_status AS ENUM (
    'В наличии',
    'В аренде',
    'На ремонте'
);


--
-- TOC entry 863 (class 1247 OID 16987)
-- Name: user_role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.user_role AS ENUM (
    'Администратор',
    'Преподаватель',
    'Ученик'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 226 (class 1259 OID 17050)
-- Name: instrument; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.instrument (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    type character varying(50),
    number character varying(50),
    status public.instrument_status DEFAULT 'В наличии'::public.instrument_status NOT NULL,
    url_image character varying(255),
    description text
);


--
-- TOC entry 225 (class 1259 OID 17049)
-- Name: instrument_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.instrument_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5094 (class 0 OID 0)
-- Dependencies: 225
-- Name: instrument_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.instrument_id_seq OWNED BY public.instrument.id;


--
-- TOC entry 228 (class 1259 OID 17063)
-- Name: lesson; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lesson (
    id integer NOT NULL,
    teacher_id integer NOT NULL,
    student_id integer NOT NULL,
    instrument_id integer,
    "time" timestamp without time zone NOT NULL,
    duration integer DEFAULT 60 CONSTRAINT lesson_minutes_not_null NOT NULL
);


--
-- TOC entry 227 (class 1259 OID 17062)
-- Name: lesson_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.lesson_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5095 (class 0 OID 0)
-- Dependencies: 227
-- Name: lesson_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.lesson_id_seq OWNED BY public.lesson.id;


--
-- TOC entry 230 (class 1259 OID 17091)
-- Name: rental; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rental (
    id integer NOT NULL,
    student_id integer NOT NULL,
    instrument_id integer NOT NULL,
    taken date DEFAULT CURRENT_DATE NOT NULL,
    returned date
);


--
-- TOC entry 229 (class 1259 OID 17090)
-- Name: rental_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.rental_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5096 (class 0 OID 0)
-- Dependencies: 229
-- Name: rental_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.rental_id_seq OWNED BY public.rental.id;


--
-- TOC entry 224 (class 1259 OID 17034)
-- Name: student; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.student (
    id integer NOT NULL,
    user_id integer NOT NULL,
    birth date,
    phone character varying(20)
);


--
-- TOC entry 223 (class 1259 OID 17033)
-- Name: student_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.student_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5097 (class 0 OID 0)
-- Dependencies: 223
-- Name: student_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.student_id_seq OWNED BY public.student.id;


--
-- TOC entry 222 (class 1259 OID 17018)
-- Name: teacher; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.teacher (
    id integer NOT NULL,
    user_id integer NOT NULL,
    subject character varying(100),
    years integer
);


--
-- TOC entry 221 (class 1259 OID 17017)
-- Name: teacher_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.teacher_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5098 (class 0 OID 0)
-- Dependencies: 221
-- Name: teacher_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.teacher_id_seq OWNED BY public.teacher.id;


--
-- TOC entry 220 (class 1259 OID 17002)
-- Name: user; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."user" (
    id integer NOT NULL,
    username character varying(50) NOT NULL,
    password character varying(150) NOT NULL,
    role public.user_role DEFAULT 'Ученик'::public.user_role NOT NULL,
    firstname character varying(50) NOT NULL,
    lastname character varying(50) NOT NULL,
    middlename character varying(50)
);


--
-- TOC entry 219 (class 1259 OID 17001)
-- Name: user_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.user_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5099 (class 0 OID 0)
-- Dependencies: 219
-- Name: user_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.user_id_seq OWNED BY public."user".id;


--
-- TOC entry 4897 (class 2604 OID 17053)
-- Name: instrument id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.instrument ALTER COLUMN id SET DEFAULT nextval('public.instrument_id_seq'::regclass);


--
-- TOC entry 4899 (class 2604 OID 17066)
-- Name: lesson id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lesson ALTER COLUMN id SET DEFAULT nextval('public.lesson_id_seq'::regclass);


--
-- TOC entry 4901 (class 2604 OID 17094)
-- Name: rental id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rental ALTER COLUMN id SET DEFAULT nextval('public.rental_id_seq'::regclass);


--
-- TOC entry 4896 (class 2604 OID 17037)
-- Name: student id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student ALTER COLUMN id SET DEFAULT nextval('public.student_id_seq'::regclass);


--
-- TOC entry 4895 (class 2604 OID 17021)
-- Name: teacher id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.teacher ALTER COLUMN id SET DEFAULT nextval('public.teacher_id_seq'::regclass);


--
-- TOC entry 4893 (class 2604 OID 17005)
-- Name: user id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."user" ALTER COLUMN id SET DEFAULT nextval('public.user_id_seq'::regclass);


--
-- TOC entry 5084 (class 0 OID 17050)
-- Dependencies: 226
-- Data for Name: instrument; Type: TABLE DATA; Schema: public; Owner: -
--
INSERT INTO public.instrument VALUES (1, 'Гитара акустическая Yamaha', 'Струнный', 'YAM-12345', 'В аренде', '/uploads/products/2689b5e2-62d4-4a5d-8ef7-2727455beff7.jpg', NULL);
INSERT INTO public.instrument VALUES (2, 'Пианино Yamaha', 'Клавишный', 'YAM-P-9876', 'В наличии', '/uploads/products/9d2c7df1-2fe9-4861-9eb1-7a17ba8b3545.jpg', NULL);
INSERT INTO public.instrument VALUES (3, 'Скрипка Stradivarius', 'Струнный', 'STR-001', 'На ремонте', '/uploads/products/d02f3b7d-1c47-4584-ab7a-9848ea236064.jpg', NULL);
INSERT INTO public.instrument VALUES (4, 'Синтезатор Roland', 'Клавишный', 'ROL-555', 'В аренде', '/uploads/products/cb2271c9-a629-4f6b-a259-75122666008c.jpg', NULL);
INSERT INTO public.instrument VALUES (5, 'Саксофон Alto', 'Духовой', 'SAX-777', 'В аренде', '/uploads/products/e2e03aa7-b84f-4ffc-8fa8-f633a89a19dc.jpg', NULL);
INSERT INTO public.instrument VALUES (6, 'Барабанная установка Pearl', 'Ударный', 'PRL-123', 'В наличии', '/uploads/products/a8c2a2ae-78b3-4029-9e63-95dccf6f1d75.jpg', NULL);
INSERT INTO public.instrument VALUES (7, 'Флейта Muramatsu', 'Духовой', 'MUR-456', 'В наличии', '/uploads/products/c22375c9-04fe-4500-bcf0-46719c947d62.jpg', NULL);



--
-- TOC entry 5086 (class 0 OID 17063)
-- Dependencies: 228
-- Data for Name: lesson; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.lesson VALUES (1, 1, 1, 1, '2026-12-21 11:00:00', 60);
INSERT INTO public.lesson VALUES (14, 1, 1, 1, '2026-12-13 12:00:00', 60);
INSERT INTO public.lesson VALUES (31, 1, 1, 1, '2026-12-23 12:00:00', 60);


--
-- TOC entry 5088 (class 0 OID 17091)
-- Dependencies: 230
-- Data for Name: rental; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.rental VALUES (6, 1, 1, '2026-12-13', '2026-12-13');


--
-- TOC entry 5082 (class 0 OID 17034)
-- Dependencies: 224
-- Data for Name: student; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.student VALUES (1, 3, '2005-05-15', '+79991112233');


--
-- TOC entry 5080 (class 0 OID 17018)
-- Dependencies: 222
-- Data for Name: teacher; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.teacher VALUES (1, 2, 'Гитара', 5);


--
-- TOC entry 5078 (class 0 OID 17002)
-- Dependencies: 220
-- Data for Name: user; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public."user" VALUES (1, 'admin', '$2b$10$v84eK8YVxMXagzD8Jd89s.0tTLnwm.OtpiMEERJANQ.ZPVVYiqYzm', 'Администратор', 'Иван', 'Иванов', 'Иванович');
INSERT INTO public."user" VALUES (3, 'student', '$2b$10$h6CcVZiZs8gIVmlwwHII9OCNuu.gstY9m6y/aUbKchD93i5Kp.gCy', 'Ученик', 'Семен', 'Семенов', 'Семенович');
INSERT INTO public."user" VALUES (2, 'teacher', '$2b$10$QUAkXnIRip5aCV1rrEKH/uwJzK2an4FJv.jLtgGStkni82eYx6x7C', 'Преподаватель', 'Петр', 'Петров', 'Петрович');


--
-- TOC entry 5100 (class 0 OID 0)
-- Dependencies: 225
-- Name: instrument_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.instrument_id_seq', 43, true);


--
-- TOC entry 5101 (class 0 OID 0)
-- Dependencies: 227
-- Name: lesson_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.lesson_id_seq', 31, true);


--
-- TOC entry 5102 (class 0 OID 0)
-- Dependencies: 229
-- Name: rental_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.rental_id_seq', 20, true);


--
-- TOC entry 5103 (class 0 OID 0)
-- Dependencies: 223
-- Name: student_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.student_id_seq', 20, true);


--
-- TOC entry 5104 (class 0 OID 0)
-- Dependencies: 221
-- Name: teacher_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.teacher_id_seq', 2, true);


--
-- TOC entry 5105 (class 0 OID 0)
-- Dependencies: 219
-- Name: user_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.user_id_seq', 28, true);


--
-- TOC entry 4916 (class 2606 OID 17061)
-- Name: instrument instrument_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.instrument
    ADD CONSTRAINT instrument_number_key UNIQUE (number);


--
-- TOC entry 4918 (class 2606 OID 17059)
-- Name: instrument instrument_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.instrument
    ADD CONSTRAINT instrument_pkey PRIMARY KEY (id);


--
-- TOC entry 4920 (class 2606 OID 17074)
-- Name: lesson lesson_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lesson
    ADD CONSTRAINT lesson_pkey PRIMARY KEY (id);


--
-- TOC entry 4922 (class 2606 OID 17101)
-- Name: rental rental_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rental
    ADD CONSTRAINT rental_pkey PRIMARY KEY (id);


--
-- TOC entry 4912 (class 2606 OID 17041)
-- Name: student student_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student
    ADD CONSTRAINT student_pkey PRIMARY KEY (id);


--
-- TOC entry 4914 (class 2606 OID 17043)
-- Name: student student_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student
    ADD CONSTRAINT student_user_id_key UNIQUE (user_id);


--
-- TOC entry 4908 (class 2606 OID 17025)
-- Name: teacher teacher_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.teacher
    ADD CONSTRAINT teacher_pkey PRIMARY KEY (id);


--
-- TOC entry 4910 (class 2606 OID 17027)
-- Name: teacher teacher_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.teacher
    ADD CONSTRAINT teacher_user_id_key UNIQUE (user_id);


--
-- TOC entry 4904 (class 2606 OID 17014)
-- Name: user user_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."user"
    ADD CONSTRAINT user_pkey PRIMARY KEY (id);


--
-- TOC entry 4906 (class 2606 OID 17016)
-- Name: user user_username_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."user"
    ADD CONSTRAINT user_username_key UNIQUE (username);


--
-- TOC entry 4925 (class 2606 OID 17085)
-- Name: lesson lesson_instrument_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lesson
    ADD CONSTRAINT lesson_instrument_id_fkey FOREIGN KEY (instrument_id) REFERENCES public.instrument(id) ON DELETE SET NULL;


--
-- TOC entry 4926 (class 2606 OID 17080)
-- Name: lesson lesson_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lesson
    ADD CONSTRAINT lesson_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.student(id) ON DELETE CASCADE;


--
-- TOC entry 4927 (class 2606 OID 17075)
-- Name: lesson lesson_teacher_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lesson
    ADD CONSTRAINT lesson_teacher_id_fkey FOREIGN KEY (teacher_id) REFERENCES public.teacher(id) ON DELETE CASCADE;


--
-- TOC entry 4928 (class 2606 OID 17107)
-- Name: rental rental_instrument_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rental
    ADD CONSTRAINT rental_instrument_id_fkey FOREIGN KEY (instrument_id) REFERENCES public.instrument(id) ON DELETE CASCADE;


--
-- TOC entry 4929 (class 2606 OID 17102)
-- Name: rental rental_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rental
    ADD CONSTRAINT rental_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.student(id) ON DELETE CASCADE;


--
-- TOC entry 4924 (class 2606 OID 17044)
-- Name: student student_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student
    ADD CONSTRAINT student_user_id_fkey FOREIGN KEY (user_id) REFERENCES public."user"(id) ON DELETE CASCADE;


--
-- TOC entry 4923 (class 2606 OID 17028)
-- Name: teacher teacher_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.teacher
    ADD CONSTRAINT teacher_user_id_fkey FOREIGN KEY (user_id) REFERENCES public."user"(id) ON DELETE CASCADE;


-- Completed on 2026-12-19 14:00:25

--
-- PostgreSQL database dump complete
--

\unrestrict ApIcaMUHtvjnEnjl9bFpDf13lPsqVWSsMgp7PNYZv7LoJdgaTpOdkoxLqFoTUf8

