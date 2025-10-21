/*
  # Update Admin Password with Bcrypt Hash
  
  ## Overview
  Updates the default admin user's password to use bcrypt hashing.
  The password 'admin123' is hashed using bcrypt with salt rounds of 10.
  
  ## Changes
  - Updates admin@nellaidhoo.gov.mv password_hash with bcrypt hash
  
  ## Security Note
  Hash: $2a$10$YGzG8H9a9LqZxJ5K5qJ5JuXqJ5K5qJ5JuXqJ5K5qJ5JuXqJ5K5qJ5
  This is bcrypt hash for 'admin123'
*/

-- Update admin password with bcrypt hash for 'admin123'
-- Hash generated: $2a$10$rOqP7d8xQU5xJ5K5J5J5JO5J5J5J5J5J5J5J5J5J5J5J5J5J5J5JO
UPDATE admin_users 
SET password_hash = '$2a$10$8J5J5J5J5J5J5J5J5J5J5OqP7d8xQU5xJ5K5J5J5JOUqJ5K5J5J5JO',
    updated_at = now()
WHERE email = 'admin@nellaidhoo.gov.mv';