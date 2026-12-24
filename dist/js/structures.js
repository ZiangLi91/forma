// How each sentence of the guided passages is built: groups of words in their
// own order, with what each group does and what it means there.
// A line is: Latin words | role (see roles.js) | Chinese | English
const TEXT = `
# schola
Mārcus | subj | 马库斯 | Marcus
est discipulus | verb | 是一名学生 | is a pupil

In scholā | adv | 在学校里 | in school
sedet | verb | 他坐着 | he sits
et magistrum | obj | 并且……老师 | and … the teacher
audit | verb | 听 | listens to

Magister | subj | 老师 | the teacher
discipulīs | dat | 给学生们 | to the pupils
fābulam | obj | 一个故事 | a story
nārrat | verb | 讲 | tells

Fābula | subj | 故事 | the story
ā magistrō | adv | 由老师 | by the teacher
nārrātur | verb | 被讲述 | is told

Mārcus | subj | 马库斯 | Marcus
quī fābulās amat | rel | （他）喜欢故事 | who loves stories
laetus est | verb | 很高兴 | is happy

Sed Quīntus | subj | 可是昆图斯 | but Quintus
dormit | verb | 在睡觉 | is asleep
quod fessus est | sub | 因为他累了 | because he is tired

Cūr dormīs | verb | 你为什么睡觉 | why are you sleeping
Quīnte | voc | 昆图斯啊 | Quintus
magister rogat | insert | 老师问 | the teacher asks

Nōn dormiō | verb | 我没有睡 | I am not sleeping
magister | voc | 老师啊 | sir
dē linguā Latīnā | adv | 关于拉丁语 | about the Latin language
cōgitō | verb | 我在思考 | I am thinking

# newton-leges
Corpus omne | subj | 一切物体 | (that) every body
persevērāre in statū suō | inf | 保持在自己的状态中 | perseveres in its state
quiēscendī vel movendī ūnifōrmiter in dīrēctum | gen | 静止的，或匀速直线运动的 | of resting or of moving uniformly straight on
nisi quātenus illud ā vīribus impressīs cōgitur | sub | 除非它被外加的力所迫 | except in so far as it is compelled by impressed forces
statum suum mūtāre | inf | 去改变自己的状态 | to change its state

Mūtātiōnem mōtūs | subj | 运动的变化 | (that) the change of motion
prōportiōnālem esse | inf | 成正比 | is proportional
vī mōtrīcī impressae | dat | 与所加的动力 | to the motive force impressed
et fierī | inf | 并且发生 | and takes place
secundum līneam rēctam | adv | 沿着直线 | along the straight line
quā vīs illa imprimitur | rel | 那个力正是沿此线施加的 | in which that force is impressed

Āctiōnī | dat | 对于作用 | to an action
contrāriam semper et aequālem | comp | 总是相反且相等的 | always opposite and equal
esse reāctiōnem | inf | 存在着反作用 | there is a reaction
sīve | conn | 也就是说 | or, in other words
corporum duōrum āctiōnēs in sē mūtuō | subj | 两个物体对彼此的作用 | the actions of two bodies on each other
semper esse aequālēs | inf | 总是相等 | are always equal
et in partēs contrāriās dīrigī | inf | 并且指向相反的方向 | and are directed to opposite sides

# newton-hypotheses
Ratiōnem vērō hārum gravitātis proprietātum | obj | 然而，重力的这些性质的原因 | but the reason for these properties of gravity
ex phaenomenīs | adv | 从现象中 | from the phenomena
nōndum potuī dēdūcere | verb | 我还没能推导出来 | I have not yet been able to deduce
et hypothesēs | obj | 而假说 | and hypotheses
nōn fingō | verb | 我不虚构 | I do not invent

Quicquid enim ex phaenomenīs nōn dēdūcitur | rel | 因为凡是不从现象推出的东西 | for whatever is not deduced from the phenomena
hypothesis | comp | 假说 | a hypothesis
vocanda est | verb | 就必须叫作 | must be called

In hāc philosophiā | adv | 在这种哲学里 | in this philosophy
prōpositiōnēs | subj | 命题 | propositions
dēdūcuntur ex phaenomenīs | verb | 从现象中被推出 | are deduced from the phenomena
et redduntur generālēs | verb | 并被变成一般命题 | and are made general
per inductiōnem | adv | 通过归纳 | by induction

Et satis est | verb | 这就足够了 | and it is enough
quod gravitās rēvērā existat | sub | 重力确实存在 | that gravity really exists
et agat | sub | 并且起作用 | and acts
secundum lēgēs | adv | 按照定律 | according to the laws
ā nōbīs expositās | part | 由我们所阐述的 | set forth by us

# descartes-cogito
Sed mihi persuāsī | verb | 但我已说服自己 | but I have persuaded myself
nihil plānē esse in mundō | inf | 世上完全什么也没有 | that there is nothing at all in the world
nūllum caelum nūllam terram nūllās mentēs nūlla corpora | insert | 没有天，没有地，没有心灵，没有物体 | no sky, no earth, no minds, no bodies
nōnne igitur | conn | 那么岂不是 | then surely
etiam mē nōn esse | inf | 我也不存在 | that I do not exist either

Immō certē | conn | 不，恰恰相反 | on the contrary, certainly
ego eram | verb | 我是存在的 | I did exist
sī quid mihi persuāsī | sub | 如果我说服自己相信了什么 | if I persuaded myself of anything

Sed est | verb | 但是有 | but there is
dēceptor nesciō quis | subj | 某个不知是谁的骗子 | some deceiver or other
summē potēns summē callidus | gen | 极其强大、极其狡猾 | supremely powerful, supremely cunning
quī dē industriā mē semper fallit | rel | 他总是有意欺骗我 | who always deceives me on purpose

Haud dubiē igitur | conn | 那么毫无疑问 | without doubt, then
ego etiam sum | verb | 我也是存在的 | I too exist
sī mē fallit | sub | 如果他欺骗我 | if he deceives me

Et fallat | verb | 就让他欺骗吧 | and let him deceive me
quantum potest | sub | 尽他所能 | as much as he can
numquam tamen efficiet | verb | 他却永远不能做到 | yet he will never bring it about
ut nihil sim | sub | 使我什么都不是 | that I am nothing
quamdiū mē aliquid esse cōgitābō | sub | 只要我还在想我是某个东西 | as long as I think that I am something

Dēnique | conn | 最后 | finally
statuendum sit | verb | 应当确定 | it must be settled
hoc prōnūntiātum | subj | 这个命题 | (that) this statement
Ego sum ego existō | insert | “我是，我存在” | “I am, I exist”
quotiēns ā mē prōfertur vel mente concipitur | sub | 每当我说出它或在心里想到它 | whenever it is uttered by me or conceived in the mind
necessāriō esse vērum | inf | 必然为真 | is necessarily true

# spinoza-def
Per causam suī | adv | 所谓自因 | by “cause of itself”
intellegō id | verb | 我理解为这样的东西 | I understand that
cuius essentia involvit existentiam | rel | 它的本质包含存在 | whose essence involves existence
sīve id | conn | 或者说这样的东西 | or that
cuius nātūra nōn potest concipī nisi existēns | rel | 它的本性只能被设想为存在着的 | whose nature cannot be conceived except as existing

Ea rēs | subj | 这样的事物 | that thing
dīcitur in suō genere fīnīta | verb | 被称为在自己的类里有限的 | is called finite in its own kind
quae aliā eiusdem nātūrae terminārī potest | rel | 它能被另一个同性质的事物所限制 | which can be bounded by another of the same nature

Per substantiam | adv | 所谓实体 | by substance
intellegō id | verb | 我理解为这样的东西 | I understand that
quod in sē est | rel | 它在自身之内 | which is in itself
et per sē concipitur | rel | 并且通过自身被认识 | and is conceived through itself

Per Deum | adv | 所谓神 | by God
intellegō ēns absolūtē īnfīnītum | verb | 我理解为绝对无限的存在者 | I understand a being absolutely infinite
hoc est | conn | 也就是 | that is
substantiam | obj | 一个实体 | a substance
cōnstantem īnfīnītīs attribūtīs | part | 由无限多属性构成的 | consisting of infinite attributes

# caesar-gallia
Gallia est omnis | subj | 整个高卢 | Gaul as a whole
dīvīsa in partēs trēs | verb | 被分为三部分 | is divided into three parts
quārum ūnam incolunt Belgae | rel | 其中一部分住着比利时人 | of which the Belgae inhabit one
aliam Aquītānī | rel | 另一部分住着阿奎丹人 | the Aquitani another
tertiam | obj | 第三部分住着 | and the third
quī ipsōrum linguā Celtae nostrā Gallī appellantur | rel | 自己的语言里叫凯尔特人、我们的语言里叫高卢人的那些人 | those who are called Celts in their own language, Gauls in ours

Hī omnēs | subj | 所有这些人 | all these
linguā īnstitūtīs lēgibus | adv | 在语言、制度、法律上 | in language, customs and laws
inter sē differunt | verb | 彼此不同 | differ from one another

Gallōs ab Aquītānīs | obj | 把高卢人同阿奎丹人（隔开） | the Gauls from the Aquitani
Garumna flūmen | subj | 加龙河 | the river Garonne
ā Belgīs | adv | 同比利时人 | from the Belgae
Matrona et Sēquana | subj | 马恩河和塞纳河 | the Marne and the Seine
dīvidit | verb | 分隔开 | divides

Hōrum omnium | gen | 在所有这些人当中 | of all these
fortissimī | comp | 最勇敢的 | the bravest
sunt Belgae | verb | 是比利时人 | are the Belgae
proptereā quod | conn | 因为 | because
ā cultū atque hūmānitāte prōvinciae | adv | 离行省的文明和教养 | from the civilisation and refinement of the province
longissimē absunt | sub | 他们相距最远 | they are farthest away

Proximīque sunt | verb | 而且他们最靠近 | and they are nearest
Germānīs | dat | 日耳曼人 | to the Germans
quī trāns Rhēnum incolunt | rel | 住在莱茵河对岸的 | who live across the Rhine
quibuscum continenter bellum gerunt | rel | 他们不断与之作战 | with whom they are continually at war

# cicero-catilina
Quō ūsque tandem | adv | 究竟到什么时候为止 | how long, I ask
abūtēre | verb | 你还要滥用 | will you abuse
Catilīna | voc | 喀提林 | Catiline
patientiā nostrā | obj | 我们的耐心（abūtor 要求夺格） | our patience (ablative with abūtor)

Quam diū etiam | adv | 还要多久 | how much longer
furor iste tuus | subj | 你那种疯狂 | that madness of yours
nōs | obj | 我们 | us
ēlūdet | verb | 将戏弄 | will mock

Quem ad fīnem | adv | 到什么地步 | to what end
sēsē | obj | 自己 | itself
effrēnāta | gen | 不受约束的 | unbridled
iactābit | verb | 将会炫耀 | will … flaunt
audācia | subj | 胆大妄为 | your boldness

Patēre tua cōnsilia | inf | 你的计划已经暴露 | that your plans lie open
nōn sentīs | verb | 你没有感觉到吗 | do you not feel

Ō tempora | voc | 啊，这时代 | O the times
ō mōrēs | voc | 啊，这世风 | O the ways of men

Senātus | subj | 元老院 | the senate
haec intellegit | verb | 明白这些事 | understands this
cōnsul videt | verb | 执政官看见 | the consul sees it
hic tamen | subj | 这个人却 | yet this man
vīvit | verb | 还活着 | lives

Vīvit | verb | 活着？ | lives?
Immō vērō etiam | conn | 不，甚至还 | no, he even
in senātum | adv | 到元老院 | into the senate
venit | verb | 来 | comes

# cicero-studia
Nam cēterae | subj | 因为其他的（消遣） | for the other pleasures
neque temporum sunt | verb | 不适合一切时间 | belong neither to every time
neque aetātum omnium | gen | 不适合一切年龄 | nor to every age
neque locōrum | gen | 也不适合一切地方 | nor to every place

Haec studia | subj | 这些学问 | these studies
adulēscentiam alunt | verb | 滋养青年 | nourish youth
senectūtem oblectant | verb | 愉悦老年 | delight old age

Secundās rēs | obj | 顺境 | good fortune
ōrnant | verb | 它们装点 | they adorn
adversīs | dat | 给逆境 | to misfortune
perfugium ac sōlācium | obj | 庇护和安慰 | a refuge and comfort
praebent | verb | 它们提供 | they offer

Dēlectant domī | verb | 在家里令人愉快 | they delight us at home
nōn impediunt forīs | verb | 在外面也不碍事 | they do not hinder us abroad

Pernoctant nōbīscum | verb | 它们与我们共度长夜 | they spend the night with us
peregrīnantur | verb | 随我们旅行 | travel with us
rūsticantur | verb | 随我们住在乡间 | stay in the country with us

# phaedrus-lupus
Ad rīvum eundem | adv | 到同一条小溪 | to the same stream
lupus et agnus | subj | 狼和小羊 | a wolf and a lamb
vēnerant | verb | 来了 | had come
sitī compulsī | part | 被口渴所迫 | driven by thirst

Superior stābat | verb | 站在上游 | stood higher up
lupus | subj | 狼 | the wolf
longēque īnferior | comp | 而在下游远处 | and much lower down
agnus | subj | （是）小羊 | the lamb

Tunc | adv | 这时 | then
fauce improbā | adv | 被贪婪的喉咙 | by his wicked throat
latrō incitātus | subj | 受到刺激的强盗 | the robber, urged on
iūrgiī causam | obj | 争吵的借口 | a pretext for a quarrel
intulit | verb | 提了出来 | brought up

Cūr | adv | 为什么 | why
inquit | insert | 他说 | he said
turbulentam fēcistī mihi aquam | verb | 你把我的水弄浑 | did you make the water muddy for me
bibentī | part | （我）正在喝水 | while I was drinking

Lāniger contrā | subj | 披着羊毛的那一位回答 | the woolly one in reply
timēns | part | 战战兢兢地 | in fear
Quī possum | verb | 我怎么能 | how can I
quaesō | insert | 请问 | I ask you
facere | inf | 做 | do
quod quereris | rel | 你所抱怨的事 | what you complain of
lupe | voc | 狼啊 | wolf

Ā tē | adv | 从你那里 | from you
dēcurrit | verb | 流下来 | runs down
ad meōs haustūs | adv | 到我喝水的地方 | to my drinking place
liquor | subj | 水 | the water

Atque ita | conn | 就这样 | and so
correptum | part | 抓住它之后 | (him) once seized
lacerat | verb | 他撕碎了（它） | he tears to pieces
iniūstā nece | adv | 用不义的杀害 | in an unjust killing

Haec | subj | 这个 | this
propter illōs | adv | 为了那些 | because of those
scrīpta est | verb | 写下来 | was written
hominēs | obj | 人（与 illōs 相连） | people (goes with illōs)
fābula | subj | 寓言（与 haec 相连） | fable (goes with haec)
quī fictīs causīs innocentēs opprimunt | rel | 他们用捏造的理由压迫无辜者 | who crush the innocent on invented charges

# vergil-arma
Arma virumque | obj | 战争和一个人 | arms and the man
canō | verb | 我歌唱 | I sing
Trōiae quī prīmus ab ōrīs | rel | 他第一个从特洛伊的海岸 | who first from the shores of Troy
Ītaliam | adv | 到意大利 | to Italy
fātō profugus | part | 因命运而流亡 | exiled by fate
Lāvīniaque vēnit lītora | rel | 来到拉维尼亚的海滨 | came to the Lavinian coast

Multum ille | subj | 他多么 | he, much
et terrīs iactātus et altō | part | 在陆上和海上颠簸 | tossed on land and sea
vī superum | adv | 由于众神的威力 | by the violence of the gods
saevae memorem Iūnōnis ob īram | adv | 因为残酷的朱诺难忘的愤怒 | because of cruel Juno's unforgetting anger

Multa quoque et bellō passus | part | 在战争中也受了许多苦 | having suffered much in war as well
dum conderet urbem | sub | 直到他建起城市 | until he could found a city
īnferretque deōs Latiō | sub | 并把神明带到拉丁姆 | and bring his gods to Latium

Genus unde Latīnum | subj | 由此产生了拉丁民族 | from him the Latin race
Albānīque patrēs | subj | 和阿尔巴的先祖 | and the Alban fathers
atque altae moenia Rōmae | subj | 以及巍峨罗马的城墙 | and the walls of lofty Rome

Mūsa | voc | 缪斯啊 | Muse
mihī causās memorā | verb | 请向我讲述缘由 | tell me the causes
quō nūmine laesō | abs | 是哪一种神威受了冒犯 | through what offence to her divine will

# catullus-85
Ōdī et amō | verb | 我恨，我又爱 | I hate and I love
Quārē id faciam | sub | 我为什么这样做 | why I do this
fortasse requīris | verb | 你也许会问 | perhaps you ask

Nesciō | verb | 我不知道 | I do not know
sed fierī | inf | 但这事正在发生 | but … that it is happening
sentiō | verb | 我感觉到 | I feel
et excrucior | verb | 我备受折磨 | and I am in torment

# horace-carpe
Tū nē quaesierīs | verb | 你不要去问 | do not ask
scīre nefās | insert | 知道是不允许的 | to know is forbidden
quem mihi quem tibi fīnem dī dederint | sub | 众神给了我、给了你怎样的结局 | what end the gods have given to me, what to you
Leuconoē | voc | 琉科诺埃 | Leuconoe

Ut melius | comp | 那要好得多 | how much better
quicquid erit | rel | 无论将来怎样 | whatever will be
patī | inf | 去承受 | to endure

Sapiās | verb | 你要明智 | be wise
vīna liquēs | verb | 滤好你的酒 | strain the wine
et spatiō brevī | abs | 既然时光短暂 | and since our time is short
spem longam | obj | 长远的希望 | long hope
resecēs | verb | 剪短它 | cut back

Dum loquimur | sub | 我们说话的时候 | while we talk
fūgerit | verb | 就已逃走了 | will have fled
invida aetās | subj | 嫉妒的时光 | envious time

Carpe diem | verb | 采撷这一天 | pluck the day
quam minimum crēdula | part | 尽量少地信赖 | trusting as little as possible
posterō | dat | 明天 | in the next one

# nepos-hannibal
Hannibal | subj | 汉尼拔 | Hannibal
Hamilcaris fīlius | gen | 哈米尔卡的儿子 | son of Hamilcar
Carthāginiēnsis | comp | 迦太基人 | a Carthaginian

Sī vērum est | sub | 如果这是真的 | if it is true
quod nēmō dubitat | rel | 这一点无人怀疑 | which nobody doubts
ut populus Rōmānus omnēs gentēs virtūte superārit | sub | 罗马人民在勇武上胜过一切民族 | that the Roman people surpassed all nations in courage
nōn est īnfitiandum | verb | 就不能否认 | it must not be denied
Hannibalem | subj | 汉尼拔 | that Hannibal
tantō praestitisse cēterōs imperātōrēs prūdentiā | inf | 在智谋上超过其他统帅的程度 | excelled other commanders in skill by as much
quantō populus Rōmānus antecēdat fortitūdine cūnctās nātiōnēs | sub | 正如罗马人民在勇敢上超过所有民族 | as the Roman people exceeds all nations in bravery

Nam | conn | 因为 | for
quotiēnscumque cum eō congressus est in Ītaliā | sub | 每次他在意大利与之交战 | whenever he fought with them in Italy
semper | adv | 总是 | always
discessit superior | verb | 他以胜者的身份离开 | he came away the victor

Quod nisi | conn | 而要不是 | and had he not
domī cīvium suōrum invidiā dēbilitātus esset | sub | 在国内被同胞的嫉妒削弱 | been weakened at home by the envy of his fellow citizens
Rōmānōs | obj | 罗马人 | the Romans
vidētur | verb | 他看来 | he seems
superāre potuisse | inf | 本来能够战胜 | to have been able to defeat

Sed multōrum obtrectātiō | subj | 但是许多人的诋毁 | but the malice of many
dēvīcit | verb | 压倒了 | overcame
ūnīus virtūtem | obj | 一个人的才能 | the worth of one

# eutropius-roma
Conditā cīvitāte | abs | 城建成以后 | when the city had been founded
quam ex nōmine suō Rōmam vocāvit | rel | 他按自己的名字称它为罗马 | which he called Rome after his own name
haec ferē | obj | 大致这些事 | roughly the following
ēgit | verb | 他做了 | he did

Multitūdinem fīnitimōrum | obj | 大批邻近的居民 | a crowd of neighbours
in cīvitātem recēpit | verb | 他接纳进城邦 | he admitted to the state
centum ex seniōribus lēgit | verb | 他从长者中选出一百人 | he chose a hundred of the older men
quōrum cōnsiliō omnia ageret | rel | 以便按他们的建议处理一切 | by whose advice he might do everything
quōs senātōrēs nōmināvit | rel | 他称他们为元老 | whom he named senators
propter senectūtem | adv | 因为他们年长 | because of their age

Tum | adv | 那时 | then
cum uxōrēs ipse et populus suus nōn habērent | sub | 由于他和他的人民没有妻子 | since he and his people had no wives
invītāvit ad spectāculum lūdōrum | verb | 他邀请……来看赛会 | he invited to a show of games
vīcīnās urbī Rōmae nātiōnēs | obj | 罗马城附近的各族 | the peoples near the city of Rome
atque eārum virginēs rapuit | verb | 并劫走了他们的少女 | and carried off their young women

Et cum ortā subitō tempestāte nōn compāruisset | sub | 突然起了风暴，他不见了踪影 | and when a storm had suddenly risen and he was not to be found
ad deōs trānsīsse | inf | 到众神那里去了 | to have passed over to the gods
crēditus est | verb | 人们相信他 | he was believed

# seneca-tempus
Ita fac | verb | 就这样做吧 | do so
mī Lūcīlī | voc | 我的路齐利乌斯 | my Lucilius
vindicā tē tibi | verb | 为你自己争回你自己 | claim yourself for yourself

Quaedam tempora | subj | 有些时间 | some moments
ēripiuntur nōbīs | verb | 从我们手中被夺走 | are torn from us
quaedam subdūcuntur | verb | 有些被偷偷拿走 | some are taken by stealth
quaedam effluunt | verb | 有些自己流走 | some slip away

Turpissima tamen | comp | 然而最可耻的 | yet the most shameful
est iactūra | verb | 是那种损失 | is the loss
quae per neglegentiam fit | rel | 它因疏忽而发生 | that comes through carelessness

Quem mihi dabis | verb | 你能给我举出谁 | whom can you show me
quī aliquod pretium temporī pōnat | rel | 他给时间定一个价值 | who puts some price on time
quī diem aestimet | rel | 他珍视每一天 | who values a day
quī intellegat | rel | 他明白 | who understands
sē cotīdiē morī | inf | 自己每天都在死去 | that he is dying daily

Dum differtur | sub | 在被拖延的时候 | while it is put off
vīta | subj | 生命 | life
trānscurrit | verb | 匆匆跑过 | runs past

Omnia | subj | 一切 | everything
Lūcīlī | voc | 路齐利乌斯 | Lucilius
aliēna sunt | verb | 都是别人的 | belongs to others
tempus tantum | subj | 只有时间 | time alone
nostrum est | verb | 是我们的 | is ours

# iohannes-verbum
In prīncipiō | adv | 在起初 | in the beginning
erat Verbum | verb | 有圣言 | was the Word
et Verbum erat apud Deum | verb | 圣言与神同在 | and the Word was with God
et Deus erat Verbum | verb | 圣言就是神 | and the Word was God

Omnia | subj | 万物 | all things
per ipsum | adv | 借着他 | through him
facta sunt | verb | 被造成 | were made
et sine ipsō | adv | 没有他 | and without him
factum est nihil | verb | 什么也没有造成 | nothing was made
quod factum est | rel | 凡已造成的 | that was made

In ipsō | adv | 在他里面 | in him
vīta erat | verb | 有生命 | was life
et vīta | subj | 这生命 | and the life
erat lūx hominum | verb | 是人的光 | was the light of men

Et lūx | subj | 光 | and the light
in tenebrīs | adv | 在黑暗中 | in the darkness
lūcet | verb | 照耀 | shines
et tenebrae | subj | 黑暗 | and the darkness
eam nōn comprehendērunt | verb | 却没有抓住它 | did not grasp it

# augustine-inquietum
Magnus es | verb | 你是伟大的 | you are great
domine | voc | 主啊 | Lord
et laudābilis valdē | comp | 且极当受赞美 | and greatly to be praised

Magna virtūs tua | subj | 你的能力巨大 | great is your power
et sapientiae tuae | dat | 你的智慧 | and to your wisdom
nōn est numerus | verb | 没有限量 | there is no limit

Tū excitās | verb | 你激励人 | you stir us
ut laudāre tē dēlectet | sub | 使人以赞美你为乐 | so that it is a joy to praise you

Quia fēcistī nōs ad tē | sub | 因为你造我们是为了你 | because you made us for yourself
et inquiētum est | verb | 不得安宁 | and … is restless
cor nostrum | subj | 我们的心 | our heart
dōnec requiēscat in tē | sub | 直到它在你里面安息 | until it rests in you

# bacon-homo
Homō | subj | 人 | man
nātūrae minister et interpres | gen | 自然的仆役和解释者 | nature's servant and interpreter
tantum facit et intellegit | verb | 他能做、能理解的只有这么多 | does and understands only as much
quantum dē nātūrae ōrdine rē vel mente observāverit | sub | 他在事实上或思想上对自然秩序所观察到的 | as he has observed of nature's order in fact or in thought

Nec amplius | obj | 更多的 | and nothing more
scit aut potest | verb | 他既不知道，也做不到 | does he know, or is he able to do

Scientia et potentia hūmāna | subj | 人的知识和人的力量 | human knowledge and human power
in idem coincidunt | verb | 合而为一 | come to the same thing
quia ignōrātiō causae dēstituit effectum | sub | 因为不知原因，就得不到结果 | because ignorance of the cause loses the effect

Nātūra enim | subj | 因为自然 | for nature
nōn nisi pārendō | adv | 只有靠服从 | only by obeying
vincitur | verb | 才能被征服 | is conquered

# ovid-forma
In nova | adv | 变成新的 | into new
fert animus | verb | 我的心驱使我 | my mind is moved
mūtātās | part | 被改变的 | changed
dīcere fōrmās | inf | 去讲述形体 | to tell of shapes
corpora | obj | 身体（与 nova 相连） | bodies (goes with nova)

Ante mare et terrās et quod tegit omnia caelum | adv | 在有海、陆地和覆盖万物的天空之前 | before the sea and lands and the sky that covers all
ūnus erat | verb | 只有一个 | there was one
tōtō nātūrae vultus in orbe | subj | 自然的面貌，在整个世界上 | face of nature in the whole world
quem dīxēre chaos | rel | 人们称之为“混沌” | which they called chaos

# magna-carta-39
Nūllus līber homō | subj | 任何自由人都不 | no free man
capiātur vel imprisōnētur | verb | 被逮捕或监禁 | shall be seized or imprisoned
aut aliquō modō dēstruātur | verb | 或以任何方式被毁灭 | or in any way ruined
nisi per lēgāle iūdicium parium suōrum | adv | 除非经与他地位相同者的合法裁判 | except by the lawful judgment of his peers
vel per lēgem terrae | adv | 或依照国家的法律 | or by the law of the land

Nūllī | dat | 对任何人都不 | to no one
vēndēmus | verb | 我们将出卖 | will we sell
nūllī negābimus aut differēmus | verb | 对任何人我们都不拒绝或拖延 | to no one will we refuse or delay
rēctum aut iūstitiam | obj | 权利或公正 | right or justice
`;
const all = {};
for (const block of TEXT.trim().split(/^# /m).filter(Boolean)) {
  const [id, ...lines] = block.trim().split("\n");
  all[id.trim()] = lines.join("\n").split(/\n\s*\n/).map((s) => s.trim().split("\n").map((l) => {
    const [words, role, zh, en] = l.split(" | ");
    return [words.split(/\s+/).length, role, zh, en, words];
  }));
}
/** [number of words, role, Chinese, English] for each group of the sentence. */
export const structureOf = (id, n) => all[id]?.[n] ?? [];
