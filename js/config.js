// 모두의 레시피가 쌓이는 Supabase 주소와 '공개' 키.
// publishable 키는 브라우저에 들어가도 되는 키다. 무엇을 할 수 있는지는 DB 권한(supabase/schema.sql)이 막는다.
// 비밀 키(secret / service_role)는 절대 여기에 넣지 않는다.
export const SUPABASE_URL = 'https://cdmkiqcwmfhuitkjixdl.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_zcJwVaaVwmZrZUOFouWAhA_ejSDFVqC';
