// API v1 · HTTPS /v1 · Authorization Bearer
// Writes require Idempotency-Key. Updates require If-Match revision.
// Success 200/201, queued 202. Reuse key only for identical retries.
// 401 reauthenticate, 403 stop, 409 refetch, 410 renew, 422 edit, 429/503 respect Retry-After.
export type Fault = { code:string; requestId:string; retryable:boolean; field?:string }
type ID = string
type UTC = string // RFC3339 UTC
type Resource = { id:ID; revision:number; updatedAt:UTC }
type Money = { minor:number; currency:'THB'|'CNY'|'USD'|'EUR'|'HKD'|'SGD'|'GBP' }
type Place = { name:string; sourceUrl:string; phoneE164?:string; timeZone:string; localHours?:string; distanceMeters?:number }
type Brief = {
  category:'dining'|'pickup'|'hotel'|'clinic'|'shopping'|'other'
  recipient:string; phoneE164:string; targetLanguage:'th'|'zh-CN'
  instructions:string; when?:UTC; timeZone:string; disclosures:string[]
  maxCost:Money; expiresAt:UTC
}
type CallState =
  | {state:'draft'|'awaiting_consent'|'queued'|'calling'|'cancelled'}
  | {state:'change_requested'; changes:string[]; expiresAt:UTC}
  | {state:'awaiting_verification'|'completed'; evidenceId:ID; summary:string; receivedAt:UTC}
  | {state:'failed'; reason:'no_answer'|'declined'|'expired'|'provider_error'}
type Task = Resource & CallState & { brief:Brief; attemptId?:ID; authorizedAt?:UTC; closedAt?:UTC }
type Rule = { mode:'inactivity'|'manual'; hours:1|2|3|4|6|8|12|24; pushChannelId:ID }
type Guard = Resource & Rule & { state:'active'|'due'|'delivery_failed'|'disabled'; dueAt:UTC }
type Group = Resource & { name:string; ownerId:ID; members:{id:ID; nickname:string}[] }
type Channel = {groupId:ID}|{directThreadId:ID}
type Message = {clientId:ID; replyTo?:ID} & ({kind:'text'; body:string}|{kind:'photo'|'video'|'voice'; mediaId:ID})
type Bill = Money & { description:string; payerId:ID; participantIds:ID[] }
type Poll = Resource & {question:string; options:{id:ID; title:string}[]; state:'open'|'closed'}
type Rating = {stars:1|2|3|4|5; comment?:string}
type Route<I,O> = {input:I; output:O}
export interface Routes {
 'POST /places/search':Route<{query:string; city:string; location?:{lat:number; lng:number}},Place[]>
 'POST /tasks':Route<Brief,Task>
 'GET /tasks/:id':Route<void,Task>
 'PATCH /tasks/:id':Route<Brief,Task>
 'POST /tasks/:id/authorize':Route<{briefRevision:number; consentId:ID},Task>
 'POST /tasks/:id/cancel':Route<void,Task>
 'POST /tasks/:id/resolve':Route<{resolved:boolean; evidenceId:ID},Task>
 'PUT /tasks/:id/rating':Route<Rating,Rating>
 'PUT /guard':Route<Rule,Guard>
 'GET /guard':Route<void,Guard|null>
 'POST /guard/activity':Route<{eventId:ID},Guard>
 'POST /guard/check-in':Route<{eventId:ID},Guard>
 'DELETE /guard':Route<void,Guard>
 'GET /groups':Route<void,Group[]>
 'POST /groups':Route<{name:string},Group>
 'POST /groups/:id/invites':Route<void,{url:string; expiresAt:UTC}>
 'POST /joins':Route<{inviteToken:string; nickname:string},{requestId:ID}>
 'POST /joins/:id/decision':Route<{approve:boolean},{state:'approved'|'declined'}>
 'POST /groups/:id/direct':Route<{recipientId:ID},{directThreadId:ID}>
 'POST /messages':Route<Channel & Message,Resource & Message>
 'POST /media':Route<Channel & {mime:string; bytes:number},{mediaId:ID; uploadUrl:string; expiresAt:UTC}>
 'POST /groups/:id/polls':Route<{question:string; options:string[]},Poll>
 'POST /polls/:id/options':Route<{title:string},Poll>
 'PUT /polls/:id/votes/:option':Route<{choice:'keen'|'ok'|'cannot'|null},Poll>
 'POST /polls/:id/plan':Route<{optionId:ID; when:UTC; timeZone:string; where:string; notes?:string},Resource>
 'POST /groups/:id/bills':Route<Bill,Resource & Bill>
 'POST /groups/:id/repayments':Route<Money & {from:ID; to:ID},Resource>
 'POST /bills/:id/reverse':Route<{reason:string},Resource>
}
// WSS /v1/events?after=cursor. Authorize each subscription, reject stale revisions.
// On cursor expiry, fetch the resource again. Never broadcast a private payload to a group.
export type Event = { cursor:string; eventId:ID; at:UTC } & (
 | {kind:'task'; value:Task} | {kind:'guard'; value:Guard}
 | {kind:'message'; channel:Channel; value:Resource & Message; senderId:ID}
 | {kind:'group'|'ledger'|'poll'; groupId:ID; revision:number}
)

// V1.1. The server derives the caller from the authenticated session.
// Only explicitly addressed group messages can create an assistant card.
export type GroupIntent = 'poll'|'plans'|'expense'|'balances'|'private_call'|'private_safety'|'help'
export type GroupCard = Resource & {
  groupId:ID; sourceMessageId:ID; actor:'banban'; intent:GroupIntent
  status:'draft'|'ready'|'closed'|'unavailable'
  audience:'group'; resourceId?:ID; summary:string
  actionFor:'host'|'requester'|'member'
}
export interface GroupAssistantRoutes {
 'POST /groups/:id/assistant':Route<{sourceMessageId:ID},GroupCard>
 'GET /groups/:id/assistant/:card':Route<void,GroupCard>
 'POST /groups/:id/assistant/:card/handoff':Route<{confirmCopy:true},{privateThreadId:ID}>
 'PUT /me/navigation':Route<{pinnedGroupId:ID|null; resumeEnabled:boolean},Resource>
}

// V1.2. First-party adapter for account.js. Keep provider credentials server-side.
type ChannelId = 'wechat'|'apple'|'google'|'phone'|'email'
type Purpose = 'login'|'recover'|'link'
type AccountProfile = {nickname:string; language:'en'|'zh'; avatarIndex:number}
type IdentityView = AccountProfile & {
 id:ID; newUser:boolean; links:Partial<Record<ChannelId,string>>
 devices:Array<{id:ID; name:string; current:boolean}>
}
type AuthFault = {code:'invalid'|'expired'|'limited'|'cancelled'|'conflict'|'offline'; retryAt?:number}
interface SignInContext {method:ChannelId; flow:Purpose; accepted:boolean}
export interface BanbanAuth {
 methods:ChannelId[]; session?:IdentityView; last?:ChannelId
 termsURL:string; privacyURL:string
 authorize(input:SignInContext & {origin:''|'join'|'create'}):Promise<IdentityView>
 sendCode(input:SignInContext & {value:string}):Promise<{id:ID;masked:string;retryAt:number}>
 verify(input:{challengeId:ID;code:string}):Promise<IdentityView>
 profile(input:AccountProfile):Promise<IdentityView>
 manage(input:{kind:'unlink'|'revoke';target:string}):Promise<IdentityView>
 manage(input:{kind:'delete'|'logout';target:''}):Promise<void>
}
