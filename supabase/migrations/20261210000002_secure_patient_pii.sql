-- Backfill an existing demo database with scripts/encrypt-patient-names.mjs
-- before applying this migration. A fresh database can apply it before seeding.
begin;

-- These checks validate storage format. AES-GCM authentication happens in Node.
alter table public.patients
  add constraint patients_full_name_ciphertext check (
    full_name_enc ~ '^v1:[A-Za-z0-9_-]{16}:[A-Za-z0-9_-]{21}[AQgw]:[A-Za-z0-9_-]{2,}$'
    and length(split_part(full_name_enc, ':', 4)) % 4 <> 1
  ),
  add constraint patients_document_hash_format check (
    document_hash is null or document_hash ~ '^sha256:[0-9a-f]{32}:[0-9a-f]{64}$'
  );

comment on column public.patients.full_name_enc is
  'Server-encrypted AES-256-GCM name (v1:iv:tag:ciphertext).';
comment on column public.patients.document_hash is
  'Optional sha256:<salt hex>:<digest hex>, with a per-document salt; never the original identifier.';

commit;
