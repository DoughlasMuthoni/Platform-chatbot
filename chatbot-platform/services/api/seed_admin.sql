-- Seed: admin user for Water Abundance Africa
-- Login email : admin@waterabundanceafrica.org
-- Login password: Admin@2025!
-- IMPORTANT: change the password after first login.
INSERT INTO organizations (id, name, slug, plan, created_at, updated_at)
VALUES ('e83b1788-7428-4fbf-a9a2-d09f12652f7a', 'Water Abundance Africa', 'water-abundance-africa', 'pro', '2026-05-05 14:14:13', '2026-05-05 14:14:13');

INSERT INTO workspaces (id, org_id, name, slug, created_at, updated_at)
VALUES ('66ffe03c-007a-4081-a071-0eb443817ef3', 'e83b1788-7428-4fbf-a9a2-d09f12652f7a', 'Water Abundance Africa', 'water-abundance-africa', '2026-05-05 14:14:13', '2026-05-05 14:14:13');

INSERT INTO users (id, org_id, email, hashed_password, full_name, role, is_active, created_at, updated_at)
VALUES ('25e181fc-2580-43d7-aad5-344b131e7cd8', 'e83b1788-7428-4fbf-a9a2-d09f12652f7a', 'admin@waterabundanceafrica.org', '$2b$12$AnfbEQcXgCAip8mg9EEyZ.bXT7.vosEWCQvOe9ZMd4npLmQUb2R3u', 'Admin', 'owner', 1, '2026-05-05 14:14:13', '2026-05-05 14:14:13');
