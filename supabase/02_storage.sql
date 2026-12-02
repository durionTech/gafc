-- RUN ONLY AFTER the Phase 1 code (signed voice-note links) is deployed.
-- Voice-note links already sent on WhatsApp stop working after this.

begin;

update storage.buckets
set public = false,
    file_size_limit = 20 * 1024 * 1024,
    allowed_mime_types = array['audio/*']
where id = 'prayers';

update storage.buckets
set file_size_limit = 10 * 1024 * 1024,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
where id = 'promises';

commit;

select id, public, file_size_limit, allowed_mime_types from storage.buckets order by id;
