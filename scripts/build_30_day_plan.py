from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics as pm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor as C
from pypdf import PdfReader
for f in ['Light','Medium']:pm.registerFont(TTFont(f,'/System/Library/Fonts/STHeiti '+f+'.ttc',subfontIndex=1))
path='output/pdf/banban-30-day-plan.pdf'
c=Canvas(path,pagesize=(595,842));c.setTitle('伴伴 banban｜日本出境游 30 天用户验证计划');c.setAuthor('banban')
navy='#112E40';green='#00776B';gray='#496374';pale='#E2F5EE';white='#FFFFFF'
def box(x,y,w,h,col,r=0):
 c.setFillColor(C(col));c.roundRect(x,842-y-h,w,h,r,stroke=0,fill=1)
def t(x,y,s,z=12,col=navy,b=False):
 f='Medium' if b else 'Light'
 if x+pm.stringWidth(s,f,z)>556: print('wide',s)
 c.setFillColor(C(col));c.setFont(f,z);c.drawString(x,842-y,s)
def page(i,title,tag):
 box(0,0,595,6,green);t(42,47,'banban  伴伴',16,green,1);t(395,46,'日本出境游   /   30 天验证计划',10,gray)
 t(42,104,title,28,navy,1);t(42,134,tag,12,gray)
 box(42,789,511,1,'#CEDFD9');t(42,812,'创始人执行手册     /     日本首站',10,gray);t(506,812,f'0{i}   /   03',10,green,1)
def h(y,s):t(42,y,s,17,navy,1)
def check(y,s):
 c.acroForm.checkbox(name='step'+str(len(checks)),x=43,y=842-y-1,size=13,buttonStyle='check',borderWidth=1,borderColor=C(green),fillColor=C(white),textColor=C(green),checked=False,fieldFlags='')
 checks.append(s);t(68,y,s,12)
checks=[]
page(1,'用 30 天找到首批 1,000 名用户','从赴日的中国自由行旅客开始，验证他们是否需要伴伴、愿意付费、愿意推荐给同行者。')
box(42,163,511,115,navy,12)
t(61,191,'明天第一件事',12,'#94E5C7',1);t(61,224,'联系航班管家，约一次赴日旅客联合测试。',19,white,1)
t(61,254,'争取在国际行程页赠送 7 天 AI 助手，让有需要的旅客主动领取。',12,white)
h(320,'先约定什么算一名有效用户')
t(42,349,'同一位旅客在本次行程中至少成功完成一项真实任务，才计入 1,000 人目标。')
t(42,371,'按人去重，另记领取人数、发起任务人数和失败次数，避免只看到成功案例。')
h(417,'创始人亲自负责三件事')
for j,(a,b) in enumerate([('谈渠道','先谈航班管家，同时联系国际流量平台和自由行旅行社作为备选。'),('访谈至少 30 人','覆盖成功、失败和中途放弃的旅客，听他们讲最近一次真实经历。'),('每天看失败任务','区分无人接听、沟通出错和结果未兑现，给最常见问题指定负责人。')]):
 y=453+j*63;t(42,y,'0'+str(j+1),13,green,1);t(73,y,a,14,navy,1);t(73,y+23,b,11.5,gray)
box(42,638,511,117,pale,10);t(60,668,'本月暂缓',14,green,1)
t(60,695,'大规模信息流投放、头部博主合作、多国扩张、新增非核心功能和拆分 APP。',11.5)
t(60,723,'优先修复影响任务结果、用户隐私和安全的问题。',11.5)
c.showPage()
page(2,'每周执行清单','点击方框即可勾选，也可打印后逐项完成。每周记录人数、任务结果和下一步决定。')
weeks=[('第 1–7 天','确定试点渠道，跑通真实电话任务',['约航班管家确认展示入口、授权流程、权益成本和测试日期。','实测日语订餐、联系酒店和接机司机，核实对方答复与实际结果。','若合作尚未排期，先通过旅行社和赴日博主招募自愿参与的旅客。']),('第 8–14 天','招募赴日用户，观察第一次使用',['联系 20 位小红书日本旅行博主，邀请他们记录真实任务和结果。','向已授权的赴日旅客开放 7 天体验，按来源记录领取和首次成功人数。','完成前 10 次访谈，找出从领取到首次成功之间最常见的障碍。']),('第 15–21 天','测试同行邀请与付费意愿',['首次任务成功后，提供同行群邀请链接，统计邀请人数和实际入群人数。','向单独的测试组展示每次旅行 39 元的套餐，明确权益并记录实付。','累计完成 20 次访谈，分别询问付费者和未付费者的决定依据。']),('第 22–30 天','对照结果，决定下一轮投入',['累计访谈至少 30 人，复查失败任务，确认修复后能否顺利完成。','按渠道计算每名有效用户的成本，计入投放、渠道分成和免费通话。','填写第 3 页复盘表，选定下一轮只优先解决的一个问题。'])]
for i,(d,a,ls) in enumerate(weeks):
 y=166+154*i;box(42,y,511,34,pale,6);t(54,y+23,d,12,green,1);t(164,y+23,a,13,navy,1)
 for j,s in enumerate(ls):check(y+62+j*29,s)
t(42,774,'测试前说明免费与付费权益的区别，已承诺的免费权益须照常兑现。',10,gray)
c.showPage()
page(3,'第 30 天，决定是否扩大获客','以下数值是首轮试验目标。按同一批次统计，行程未结束的用户单列，样本不足时继续观察。')
box(42,162,511,61,pale,8);t(56,187,'有效用户   ________  /  1,000 人',13,green,1);t(310,187,'完成访谈   ________  /  30 人',13,green,1)
t(56,210,'统计日期  ________________          渠道  __________________________',11,gray)
box(42,242,511,33,navy,5)
for x,s in zip([52,175,391,478],['指标','计算方法','目标','实测']):t(x,264,s,11,white,1)
for j,(a,b,g) in enumerate([('任务完成率','成功任务数 ÷ 全部有效任务数','≥90%'),('用户满意度','成功后有效评分的平均值（5 分制）','≥4.5 分'),('人均完成任务数','成功任务数 ÷ 发起任务的旅客人数','≥3 次'),('主动邀请比例','主动邀请者 ÷ 有效用户数','≥30%'),('付费转化率','实付未退款人数 ÷ 看到报价的人数','≥10%')]):
 y=275+43*j
 if j%2==0:box(42,y,511,43,'#F1F6F6')
 for x,s in zip([52,175,391,478],[a,b,g,'______']):t(x,y+27,s,10.8,green if x==391 else navy,x==391)
t(42,512,'同一任务重拨只计一次，未接通也记入结果。订餐以确认预约为准，仅接通电话不算成功。',10.5,gray)
t(42,532,'另记评分人数和报价人数。比较渠道时，同时看每名付费用户的获客成本与实际毛利。',10.5,gray)
h(573,'复盘时回答三个问题')
for j,s in enumerate(['需要吗？旅客反复交给伴伴做的事是什么？','愿意付费吗？哪些任务让旅客愿意花 39 元？','愿意推荐吗？被邀请的人有没有成功完成任务？']):
 y=605+j*42;t(42,y,s,11.5);box(42,y+15,511,0.7,'#B4C8C9')
t(42,743,'下一步决定',13,green,1);t(132,743,'有需求、付费和推荐证据，且毛利足以覆盖获客成本，再逐步加量。',11)
t(42,770,'下一轮最先解决的问题    _____________________________________________________',11)
c.save()
p=PdfReader(path);print(len(p.pages),len(p.get_fields()));assert len(p.get_fields())==12 and len(p.pages)==3
