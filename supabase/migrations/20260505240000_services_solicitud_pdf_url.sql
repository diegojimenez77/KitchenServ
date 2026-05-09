-- URL pública del PDF de orden generado al enviar la solicitud web (bucket service-evidence).

alter table public.services
  add column if not exists solicitud_pdf_url text;

comment on column public.services.solicitud_pdf_url is
  'PDF de orden de solicitud subido tras envío público (Storage público URL).';

create or replace function public.guest_set_solicitud_pdf_url(
  p_service_id uuid,
  p_guest_token uuid,
  p_pdf_public_url text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  tok uuid;
begin
  if p_pdf_public_url is null or length(trim(p_pdf_public_url)) = 0 then
    raise exception 'URL PDF requerida';
  end if;

  select s.guest_upload_token
  into tok
  from public.services s
  where s.id = p_service_id;

  if tok is null or tok <> p_guest_token then
    raise exception 'Token de carga inválido o ausente para este servicio';
  end if;

  update public.services
  set solicitud_pdf_url = trim(p_pdf_public_url)
  where id = p_service_id;
end;
$$;

grant execute on function public.guest_set_solicitud_pdf_url(uuid, uuid, text) to anon;
