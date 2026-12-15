# 온라인 기록 저장 설정 (Supabase 무료 플랜)

설정하면 생기는 것
- 9호관 무한 쌓기 순위표가 **학교 전체 순위**(개인 · 학과)가 돼요.
- 1~8호관 클리어 기록이 서버에도 저장되고, **이어하기 코드**(8글자)로 다른 기기에서 이어서 할 수 있어요.
- 설정 전이나 서버에 연결이 안 될 때는 지금처럼 이 기기에만 저장돼요.

> 무료 플랜(Free)만 써요. 결제 정보 입력이 필요한 화면이 나오면 진행하지 말고 건너뛰세요.
> 무료 프로젝트는 1주일 동안 아무도 접속하지 않으면 잠깐 멈출 수 있어요. 대시보드에서 다시 켜면 돼요(Restore).

## 1. 가입하고 프로젝트 만들기
1. https://supabase.com 접속 → **Start your project** → **Continue with GitHub** 로 가입
2. 조직(Organization) 만들기: 이름 아무거나, 플랜은 **Free**
3. **New project**
   - Name: `dmu-campus-stack`
   - Database Password: **Generate a password** 누르고 따로 안전하게 보관 (코드나 채팅에 붙여넣지 않기)
   - Region: **Northeast Asia (Seoul)**
   - **Create new project** → 1~2분 기다리기

## 2. 테이블 · 보안 규칙 만들기 (복사 → 붙여넣기 → Run)
1. 왼쪽 메뉴 **SQL Editor** → **New query**
2. 이 폴더의 [`setup.sql`](setup.sql) 내용을 통째로 복사해서 붙여넣기
3. 오른쪽 아래 **Run** → `Success. No rows returned` 가 나오면 끝
   - "destructive operation" 경고가 뜨면 내용 확인 후 실행해도 돼요 (권한 정리 구문 때문이에요)

## 3. 공개 키 2개 복사
왼쪽 아래 **Project Settings** → **API Keys** (또는 **Data API**)
- **Project URL**: `https://xxxx.supabase.co`
- **Publishable key**: `sb_publishable_...` (예전 화면이면 **anon public** 키 `eyJ...`)

이 두 값은 원래 웹페이지에 공개되는 값이라 채팅에 보내도, 코드에 넣어도 괜찮아요.
⚠️ **secret key / service_role key 는 절대 복사하거나 보내지 마세요.**

## 4. 코드에 넣기
`js/config.js` 의 빈 칸 두 개에 붙여넣기 (또는 Claude에게 두 값을 보내기)

```js
window.DMU_CONFIG = {
  supabaseUrl: "https://xxxx.supabase.co",
  supabaseKey: "sb_publishable_...",
};
```

## 업데이트할 때 (v2: 한 사람 한 기록)
`setup.sql` 이 바뀌면 SQL Editor 에서 **새 내용을 통째로 다시 Run** 하면 돼요. 여러 번 실행해도 괜찮아요.
- v2 부터 순위표는 이어하기 코드 1개당 1줄이에요. 첫 기록 때 고른 학과 · 학번(또는 교직원)은 잠기고, 닉네임과 최고 기록만 바뀌어요.
- v3 부터 점수는 안 쓰고 층수로만 순위를 매겨요. 같은 층이면 그 층을 먼저 쌓은 사람이 위예요.
- v1 때 남긴 기록(`scores` 표)은 지우지 않지만 새 순위표에는 안 나와요.

## 보안은 어떻게 돼 있나요?
- 테이블은 RLS(행 수준 보안)를 켜고 허용 규칙을 하나도 안 만들어서, 브라우저에서 표를 직접 읽거나 고칠 수 없어요.
- 대신 정해진 함수 6개만 부를 수 있어요: `submit_score`, `get_profile`, `top_players`, `top_depts`, `save_progress`, `load_progress`
- 함수 안에서 닉네임 10자, 학과는 학교 학과 목록 안에서만, 층수 0~500 같은 범위를 검사하고, 3초 안에 연달아 올리는 걸 막아요.
- 진행도는 **합치기만** 돼서 남이 코드를 알아도 기록을 지울 수는 없어요.
- 학번 전체나 이름은 저장하지 않아요 (닉네임 · 학과 · 학번 앞 두 자리 또는 교직원만).
