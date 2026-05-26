import {
    _decorator,
    AudioClip,
    AudioSource,
    Button,
    Component,
    EditBox,
    easing,
    Label,
    Mask,
    Node,
    ResolutionPolicy,
    Sprite,
    SpriteFrame,
    tween,
    Tween,
    UIOpacity,
    UITransform,
    Vec3,
    view,
    Widget,
} from 'cc';
const { ccclass, property } = _decorator;

// ---------------------------------------------------------------------------
// 剧情数据结构
// ---------------------------------------------------------------------------

/** 单个选项：显示文字与跳转目标场景 id */
export interface StoryChoice {
    text: string;
    /** 下一个场景在 storyData 中的 key，例如 "scene2" */
    next: string;
    /** 点击选项时播放的反馈音效：good / bad */
    emotion?: 'good' | 'bad';
}

/** 结局卡「剧情回溯」：回到指定场景与 step */
export interface StoryEndingRetry {
    text: string;
    scene: string;
    /** 进入第几步（0-based）；省略则从该场景第一步开始 */
    stepIndex?: number;
}

/** 分支结局卡展示数据（choices 为空且配置了 ending 时显示） */
export interface StoryEnding {
    title: string;
    desc: string;
    /** 对应 endingIconMap 的 key，如 cold / warm / lonely */
    icon?: string;
    /** 可选：主按钮自定义文案与跳转（获得奖励弹窗等；未配置则主按钮为「重玩」并回到 scene1） */
    continue?: StoryEndingRetry;
    /** 可选：结局面板上的第二按钮文案与跳转 */
    retry?: StoryEndingRetry;
    /** 为 true 时先弹出命名输入框，确认后再显示本结局卡 */
    requiresDogName?: boolean;
}

/** 单步内可选的演出（不依赖 lineIndex） */
export type StoryStepEvent = {
    playCatAnimation?: boolean;
    /** 医院外景：小猫从屏幕中间偏左窜向右侧屏外 */
    playHospitalCatRun?: boolean;
    /** 小狗从屏幕中央向右追出屏外（与文案同步，使用 dogRunSprite） */
    playDogRunRight?: boolean;
    hideDog?: boolean;
    deferChoices?: boolean;
};

/**
 * 剧情单步：一次点击推进一层；仅写本步相对场景默认值有变化的内容。
 */
export interface StoryStep {
    text: string;
    bg?: string;
    dog?: string;
    dogPos?: { x: number; y: number };
    dogScale?: number;
    dogScaleX?: number;
    dogScaleY?: number;
    doctor?: string;
    doctorPos?: { x: number; y: number };
    doctorScale?: number;
    doctorScaleX?: number;
    doctorScaleY?: number;
    olddoctor?: string;
    olddoctorPos?: { x: number; y: number };
    olddoctorScale?: number;
    olddoctorScaleX?: number;
    olddoctorScaleY?: number;
    /** soundMap key，进入本步时播放 */
    sound?: string;
    choices?: StoryChoice[];
    ending?: StoryEnding;
    event?: StoryStepEvent;
}

/** 一个场景：场景级默认立绘/背景 + 逐步 `steps` */
export interface StoryScene {
    bg: string;
    dog: string;
    doctor?: string;
    doctorPos?: { x: number; y: number };
    doctorScale?: number;
    doctorScaleX?: number;
    doctorScaleY?: number;
    olddoctor?: string;
    olddoctorPos?: { x: number; y: number };
    olddoctorScale?: number;
    olddoctorScaleX?: number;
    olddoctorScaleY?: number;
    dogPos?: { x: number; y: number };
    dogScale?: number;
    dogScaleX?: number;
    dogScaleY?: number;
    /** 环境音 key（对应 soundMap），循环播放 */
    ambient?: string;
    /** 进入场景时依次触发的一次性音效 key 列表 */
    sounds?: string[];
    /** 逐步推进 */
    steps: StoryStep[];
}

/** 全部剧情：场景 id -> 场景数据 */
export type StoryData = Record<string, StoryScene>;

/** soundMap 中每一项：音频资源 + 独立音量 */
export type StorySoundEntry = { clip: AudioClip | null; volume: number };

/**
 * 剧情数据表：通过 key 切换场景，choices 数量可为 1～3（或更多，但本组件只展示前 3 个）
 */
export const storyData: StoryData = {
    scene1: {
        bg: 'street',
        dog: '',
        ambient: 'street_night',
        steps: [
            { text: '今天本来只是普通的一天。' },
            { text: '下班有点晚，回家路上很安静。' },
            {
                text: '突然，你听到一声很轻的呜咽...',
                sound: 'dog_whimper',
                choices: [
                    { text: '走近看看', next: 'scene2'},
                    { text: '当做没听见，继续走', next: 'scene1_go'},
                ],
            },
        ],
    },
    scene1_go: {
        bg: 'street',
        dog: '',
        sounds: ['dog_whimper'],
        steps: [
            { text: '你走了两步。' },
            {
                text: '那声音还在。',
                choices: [
                    { text: '回头看看', next: 'scene2' },
                    { text: '聋了，继续走', next: 'ending_cold'},
                ],
            },
        ],
    },
    ending_cold: {
        bg: 'street',
        dog: '',
        ambient: 'street_night',
        steps: [
            { text: '你没有停下脚步。' },
            { text: '那声音渐渐被夜色吞没。' },
            {
                text: '一切仿佛没有发生过。',
                choices: [],
                ending: {
                    title: '无情路人甲',
                    desc: '有些缘分，一旦错过，就再也回不来了。',
                    icon: 'cold',
                    retry: {
                        text: '听力恢复了',
                        scene: 'scene1',
                        stepIndex: 2,
                    },
                },
            },
        ],
    },



    scene2: {
        bg: 'corner',
        dog: 'blood',
        dogPos: { x: 170, y: -552 },
        dogScale:1,
        sounds: ['dog_whimper'],
        steps: [
            { text: '"哇，是一只小狗"' },
            { text: '角落里，一只脏兮兮的小狗蜷缩着。' },
            { text: '它看见你，又往后缩了一下。' },
            {
                text: '他的脚好像受伤了。',
                choices: [
                    { text: '伸手摸摸他', next: 'scene3_approach' },
                    { text: '先去买点吃的', next: 'scene3_food' },
                ],
            },
        ],
    },

    scene3_approach: {
        bg: 'corner',
        dog: 'angry',
        dogPos: { x: -8, y: -458 },
        dogScaleX: 410 / 770, 
        dogScaleY: 457 / 645,  
        sounds: ['dog_growl'],
        steps: [
            { text: '你刚靠近一步，它立刻紧张起来。' },
            { text: '露出尖牙，喉咙发出呼呼的声音如同低吼。' },
            {
                text: '...你停住了。',
                choices: [
                    { text: '硬着头皮摸一摸', next: 'ending_hurt' },
                    { text: '还是去买点吃的吧', next: 'scene3_food' },
                ],
            },
        ],
    },

    ending_hurt: {
        bg: 'corner',
        dog: 'hurt_2',
        dogPos: { x: -319, y: -495 },
        dogScaleX: 638 / 770,
        dogScaleY: 511 / 645,
        sounds: ['dog_growl'],
        steps: [
            { text: '你硬着头皮摸了摸它。' },
            {
                text: '不料被小狗一口咬住手指',
                choices: [],
                ending: {
                    title: '神勇莽夫',
                    desc: '冲动起来，我自己都害怕',
                    icon: 'hurt',
                    retry: {
                        text: '保证不摸了',
                        scene: 'scene2',
                        stepIndex: 3,
                    },
                },
            },
        ],
    },

    scene3_food: {
        bg: 'corner',
        dog: 'blood',
        sounds: ['dog_whimper'],
        dogPos: { x: 170, y: -552 },
        dogScale: 1,
        steps: [
            { text: '你去便利店买了点吃的。' },
            {
                text: '再回来的时候，它还在原地。',
                choices: [{ text: '把食物放在地上', next: 'scene_cat_steal' }],
            },
        ],
    },

    scene_cat_steal: {
        bg: 'corner',
        dog: 'not_eat',
        dogPos: { x: -131, y: -480 },
        dogScaleX: 569 / 770,
        dogScaleY: 454 / 645,
        steps: [
            { text: '你把食物放在地上' },
            { text: '它慢慢低头，' },
            {
                text: '突然，一道影子从旁边窜了出来！',
                event: { playCatAnimation: true },
                dog: 'full',
                dogPos: { x: -113, y: -479 },
                dogScaleX: 510 / 770,
                dogScaleY: 452 / 645,
            },
            {
                text: '...食物不见了。',
                choices: [
                    { text: '再掏掏购物袋', next: 'scene4_eat' },
                    { text: '回便利店重新买一份', next: 'ending_bye' },
                ],
            },
        ],
    },

    scene4_eat: {
        bg: 'corner',
        dog: 'hotdog',
        dogPos: { x: -113, y: -488 },
        dogScaleX: 510 / 770,
        dogScaleY: 470 / 645,
        steps: [
            { text: '你只好掏出了给自己买的晚饭' },
            { text: '它慢慢靠近,' },
            {
                text: '低头开始吃东西。',
                dog: 'eat',
                dogPos: { x: -119, y: -477 },
                dogScaleX: 542 / 770,
                dogScaleY: 452 / 645,
                sound: 'dog_eat',
            },
            {
                text: '吃得很急,中途抬头看了你一眼。',
                choices: [{ text: '在旁边坐下', next: 'scene5_stay' }],
            },
        ],
    },

    ending_bye: {
        bg: 'corner',
        dog: '',
        steps: [
            { text: '你从便利店又买了一份食物。' },
            { text: '返回那个角落的时候' },
            {
                text: '它已经不在了。',
                choices: [],
                ending: {
                    title: '意难平',
                    desc: '它会去哪里呢？你站在原地想了很久，也只好离开了。',
                    icon: 'bye',
                    retry: {
                        text: '掏掏购物袋',
                        scene: 'scene_cat_steal',
                        stepIndex: 3,
                    },
                },
            },
        ],
    },

    scene5_stay: {
        bg: 'corner',
        dog: 'full',
        dogPos: { x: -94, y: -477 },
        dogScaleX: 491 / 770,
        dogScaleY: 452 / 645,
        steps: [
            { text: '你坐在一旁。' },
            { text: '它吃完之后，没有离开。' },
            {
                text: '只是安静地待在那里',
                choices: [
                    { text: '伸手摸摸他', next: 'scene6_end' },
                    { text: '再等等看', next: 'scene5_loop' },
                ],
            },
        ],
    },

    scene5_loop: {
        bg: 'corner',
        dog: 'full',
        steps: [
            { text: '你们都没有动。' },
            { text: '夜很安静。' },
            { text: '它没有走。' },
            {
                text: '你也没有离开。',
                choices: [{ text: '伸手摸摸他', next: 'scene6_end' }],
            },
        ],
    },

    scene6_end: {
        bg: 'corner',
        dog: 'touch',
        dogPos: { x: -229, y: -419 },
        dogScaleX: 761 / 770,
        dogScaleY: 568 / 645,
        sounds: ['yingying'],
        steps: [
            { text: '这次他竟然没有向我低吼' },
            { text: '低下头让我摸他' },
            { text: '他的前腿在渗血' },
            {
                text: '要不要带他去医院呢',
                choices: [
                    { text: '带他去医院', next: 'chapter2_start' },
                    { text: '太晚了，你先回家了', next: 'go_home_ending' },
                ],
            },
        ],
    },

    go_home_ending: {
        bg: 'street',
        dog: '',
        steps: [
            { text: '你转身离开' },
            {
                text: '回过头时它也离开了。',
                bg: 'corner',
                dog: '',
                event: { deferChoices: true },
                choices: [],
                ending: {
                    title: '好人卡一张',
                    desc: '谢谢你的一饭之恩,你是个好人',
                    icon: 'goodman',
                    retry: {
                        text: '想再摸摸它',
                        scene: 'scene6_end',
                        stepIndex: 0,
                    },
                },
            },
        ],
    },

    // ---------------- 第二章：医院 ----------------

    chapter2_start: {
        bg: 'corner',
        dog: 'hug',
        dogPos: { x: -4, y: -701 },
        dogScaleX: (1005 / 770) * 1.5,
        dogScaleY: 1.5,
        ambient: 'street_night',
        steps: [
            { text: '你抱着它。' },
            { text: '很轻，比你想象中还轻。' },
            { text: '它在你怀里轻轻动了一下。' },
            {
                text: '接连走了两家医院，都关门了。',
                bg: 'closed_hospital',
                event: { hideDog: true },
                choices: [{ text: '继续寻找', next: 'c2_find_hospital' }],
            },
        ],
    },

    c2_find_hospital: {
        bg: 'hospital_outside',
        dog: '',
        steps: [
            { text: '总算在街角的末尾找到一间亮着灯的宠物医院。' },
            { text: '“可算找到了！”你松了一口气。' },
            {
                text: '怀里的小狗突然轻轻拱了拱你。',
                dog: 'hug_unconfortable',
                dogPos: { x: -4, y: -701 },
                dogScaleX: (1005 / 770) * 1.5,
                dogScaleY: 1.5,
                sound: 'dog_whimper',
                choices: [
                    { text: '推门进去', next: 'c2_enter_hospital' },
                    { text: '再犹豫一下', next: 'c2_hesitate' },
                ],
            },
        ],
    },

    c2_hesitate: {
        bg: 'hospital_outside',
        dog: '',
        steps: [
            { text: '正犹豫的时候。' },
            {
                text: '从医院溜出了一只小猫。',
                event: { playHospitalCatRun: true },
            },
            { text: '这只小猫怎么有点面熟。' },
            {
                text: '小狗看到小猫好像碰到敌人一样从你怀里跳地跑去',
                event: { playDogRunRight: true },
                choices: [],
                ending: {
                    title: '获得撒手没',
                    desc: '你甚至没来得及反应，它已经消失在夜色里了。',
                    icon: 'sashoumei',
                    retry: {
                        text: '赶紧追上去',
                        scene: 'c2_find_hospital',
                        stepIndex: 2,
                    },
                },
                
            },
        ],
    },

    c2_enter_hospital: {
        bg: 'hospital_inside',
        dog: '',
        doctor: '',

        sounds: ['opendoor'],
        ambient: 'none',
        steps: [
            { text: '“像这样，这种包扎方式不仅美观，也能够让狗狗行动自如...”' },
            { text: '医生突然看到我，匆忙关掉屏幕。' },
            { text: '“你好我是阿瑞，是一名实习医生，今天老师临时有事外出了，请问有什么可以帮到你吗？”' ,
                doctor: 'chujian',
                doctorPos: { x: -50, y: -247 },
            },
            {
                text: '竟然是实习医生啊...',
                choices: [
                    { text: '硬着头皮给他小狗', next: 'c2_check_baoza' },
                    { text: '你决定换一间医院', next: 'change_hospital' },
                ],
            },
        ],
    },

    change_hospital: {
        bg: 'hospital_outside',
        dog: '',
        steps: [
            { text: '你离开了这家医院。' },
            { text: '你在街头又反复找了很久，却也没再找到一间开门的医院。' ,
                bg: 'corner',
                choices: [],
                ending: {
                    title: '《绝望小狗》',
                    icon: 'despair',
                    desc: '找医院找到怀疑人生，看来只有相信那个新手了',
                    retry: {
                        text: '去刚才的医院',
                        scene: 'c2_enter_hospital',
                        stepIndex: 2,
                    },
                },
            },
        ],
    },


    c2_check_baoza: {
        bg: 'hospital_inside_2',
        dog: 'blood',
        dogPos: { x: 485, y: -424 },
        dogScaleX: 1265 / 770,
        dogScaleY: 1019 / 645,
        doctor: 'check',
        doctorPos: { x: -173, y: 0 },
        doctorScaleX: 688 / 736,
        doctorScaleY: 1136 / 1424,
        steps: [
            { text: '你只好硬着头皮让他处理这只小狗。'},
            { text: '虽然是个新手，' },
            { text: '但这个医生还挺耐心的，不仅帮小狗处理了伤口，还化验了血样。', 
                dog: 'chuli',
                dogPos: { x: 190, y: -273 },
                dogScaleX: 668 / 770,
                dogScaleY: 710 / 645,
            },
            { text: '但是...他突然停下手。',
                doctor: 'baoza',
                doctorPos: { x: -229, y: 50 },
                doctorScaleX: 670 / 736,
                doctorScaleY: 1318 / 1424,
             },
            { text: '“包扎一直不是我的强项，你可不可以帮我一起操作一下？”' },
            {
                text: '突然被问这么冒昧的问题，当然是...',
                choices: [{ text: '让实习医生独立操作', next: 'c2_get_baoza_1' },
                    { text: '还是帮一下忙吧', next: 'c2_get_baoza_2' },
                ],
            },
        ],
    },

    c2_get_baoza_1: {
        bg: 'hospital_inside_2',
        dog: '',
        steps: [
            {
                text: '',
                choices: [],
                ending: {
                    title: '获得木乃伊小狗',
                    icon: 'baoza_1',
                    desc: '实习医生独自完成了包扎。',
                    continue: { text: '继续', scene: 'c2_bighand' },
                    retry: { text: '重新包扎', scene: 'c2_check_baoza', stepIndex: 5 },
                },
            },
        ],
    },

    c2_get_baoza_2: {
        bg: 'hospital_inside_2',
        dog: '',
        steps: [
            {
                text: '',
                choices: [],
                ending: {
                    title: '获得超巨大木乃伊小狗',
                    icon: 'baoza_2',
                    desc: '你们携手完成了包扎。',
                    continue: { text: '继续', scene: 'c2_bighand' },
                    retry: { text: '重新包扎', scene: 'c2_check_baoza', stepIndex: 5 },
                },
            },
        ],
    },

    c2_bighand: {
        bg: 'hospital_inside_2',
        dog: 'current',
        dogPos: { x: 190, y: -273 },
                dogScaleX: 668 / 770,
                dogScaleY: 710 / 645,
        doctor: 'speak',
        doctorPos: { x: -229, y: 50 },
        doctorScaleX: 670 / 736,
        doctorScaleY: 1318 / 1424,
        steps: [
            { text: '血项化验结果出来了' },
            { text: '"有一些炎症，吃两天药就可以了，其他一切正常。"医生说。' },
            { text: '"是个命大的宝宝呢，快跟着你的新主人回家吧。"' },
            { text: '咦？新主人？' },
            { text: '"我还没有决定收留他呢..."你匆忙答道。' },
            {
                text: '所以你要收留他吗？还是帮你联系救助站呢？',
                choices: [
                    { text: '联系救助站', next: 'c2_center' },
                    { text: '犹豫之后，决定收留他', next: 'c2_takehimhome' },
                ],
            },
        ],
    },

    c2_center: {
        bg: 'hospital_wall',
        dog: '',
        steps: [
            { text: '医生转身去给救助站打电话,' },
            { text: '你无意间看到墙面上许多小狗被领养的照片，'},
            { text: '有只小狗已经3年多没有人领养了,' },
            { text: '它的样子和你刚刚捡到的小狗好像...'  ,
                choices: [],
                ending: {
                    title: '《漫长的等待》',
                    icon: 'wait',
                    desc: '这只小狗会不会也等不到它的主人呢？',
                    retry: {
                        text: '再犹豫一下',
                        scene: 'c2_bighand',
                        stepIndex: 4,
                    },
                },
            },
        ],
    },

    c2_takehimhome: {
        bg: 'hospital_inside',
        dog: 'current',
        dogPos: { x: 170, y: -238 },
        dogScaleX: 442 / 770,
        dogScaleY: 475 / 645,
        doctor: 'speak',
        doctorPos: { x: -229, y: 50 },
        doctorScaleX: 670 / 736,
        doctorScaleY: 1318 / 1424,
        steps: [
            { text: '虽然它被包扎成这样。' },
            { text: '但还是挪动着身子靠近你。',
                dog: 'current',
                dogPos: { x: 139, y: -400 },
                dogScaleX: 522 / 770,
                dogScaleY: 570 / 645,
             },
            { text: '这时，又有一名医生走进医院。' ,
                olddoctor: 'jinmen',
                olddoctorPos: { x: 254, y: 81 },
            },
            { text: '他看了看小狗，怒火中烧，于是阿瑞头顶多了一个大包',
                olddoctor: 'wunai',
                olddoctorPos: { x: 254, y: 81 },
                doctor: 'aida',
                doctorPos: { x: -224, y: 97 },
                doctorScaleX: 679 / 736,
                doctorScaleY: 1331 / 1424,
             },
            { text: '他重新把小狗包扎并抱给我' ,
                olddoctor: 'weixiao',
                olddoctorPos: { x: 0, y: -25 },
                olddoctorScaleX: 945 / 736,
                olddoctorScaleY: 1437 / 1424,
                doctor: '',
                dog: 'baoza_3',
                dogPos: { x: 139, y: -400 },
                dogScaleX: 522 / 770,
                dogScaleY: 570 / 645,
            },
            {    
              text: '“今天是阿瑞第一天上岗，费用给你减免，只需要付药费和物料费就可以啦。”医生说。',
                choices: [
                    {
                        text: '那真是太好了',
                        next: 'chapter1_polaroid',
                    },
                ],
            },
        ],
    },

    chapter1_polaroid: {
        bg: 'hospital_inside',
        dog: 'hug_home',
        dogPos: { x: -4, y: -701 },
        dogScaleX: (1005 / 770) * 1.5,
        dogScaleY: 1.5,
        doctor: 'aida',
        doctorPos: { x: -224, y: 97 },
        doctorScaleX: 679 / 736,
        doctorScaleY: 1331 / 1424,
        olddoctor: 'weixiao',
        olddoctorPos: { x: 300, y: 97 },
        olddoctorScaleX: 945 / 736,
        olddoctorScaleY: 1436 / 1424,

        sounds: ['chapter_end'],
        steps: [
            { text: '总得叫他点什么吧？' },
            {
                text: '给他取个名字吧。',
                choices: [],
                ending: {
                    title: '获得珍贵回忆',
                    desc: '今天起，我有小狗啦！他的名字是{dogName}，已收录进【回忆相册】。',
                    icon: 'ihaveadog',
                    requiresDogName: true,
                },
            },
        ],
    },
};

// ---------------------------------------------------------------------------
// GameManager：根据 currentSceneId 驱动 UI
// ---------------------------------------------------------------------------

@ccclass('GameManager')
export class GameManager extends Component {
    /** 当前场景 id（与 storyData 的 key 对应） */
    currentSceneId: string = 'scene1';

    /** 当前 steps 进度下标（0-based） */
    currentLineIndex: number = 0;

    /** 当前 scene 的 steps 是否已经全部显示完毕 */
    isTypingFinished: boolean = false;

    /** 是否已进入“等待显示选项”或“已显示选项”阶段，防止重复触发 */
    isShowingChoices: boolean = false;

    /** 文本推进点击防抖锁 */
    isClickLocked: boolean = false;

    /** 结局卡等响应式布局是否已初始化（避免重复挂组件） */
    private _responsiveLayoutReady: boolean = false;

    /** 小猫抢食物 tween 播放中：屏蔽 nextNode 与选项 */
    private isCatStealAnimating: boolean = false;

    /** 小狗追出屏外 tween 播放中 */
    private isDogRunAnimating: boolean = false;

    /** BottomPanel 是否处于选项模式（仅模式切换时播放 BG 淡入淡出） */
    private isBottomPanelInChoiceMode = false;

    /** 木乃伊小狗分支形态：baoza_1 / baoza_2；c2_takehimhome 后可为 baoza_3 */
    currentDogVariant: string = '';

    /** 玩家为小狗取的名字；空时 {dogName} 显示为「小狗」 */
    dogName: string = '';

    // ----- 剧情主文本 -----
    @property(Label)
    storyLabel: Label = null!;

    @property(Node)
    bottomPanel: Node | null = null;

    // ----- 点击推进的透明区域（只点它才推进） -----
    @property(Node)
    nextNode: Node = null!;

    // ----- 章节之间的过渡按钮（只点它才推进） -----
    @property(Node)
    chapterButton: Node | null = null;

    /** 分支结局卡根节点（StoryScene.ending 存在且 choices 为空时显示） */
    @property(Node)
    endingPanel: Node | null = null;

    @property(Label)
    endingTitleLabel: Label | null = null;

    @property(Label)
    endingDescLabel: Label | null = null;

    /** 结局卡内「重新开始」按钮 */
    @property(Button)
    endingRestartButton: Button | null = null;

    /** 结局卡内「剧情回溯」按钮（无 `ending.retry` 时隐藏） */
    @property(Button)
    endingRetryButton: Button | null = null;

    @property(Label)
    endingRetryLabel: Label | null = null;

    @property(Sprite)
    endingIcon: Sprite | null = null;

    @property([SpriteFrame])
    endingIconList: SpriteFrame[] = [];

    private endingIconMap: Record<string, SpriteFrame> = {};

    @property(Node)
    nameInputPanel: Node | null = null;

    @property(EditBox)
    dogNameInput: EditBox | null = null;

    @property(Button)
    confirmDogNameButton: Button | null = null;

    // ----- 三个固定按钮及其上的文字 -----
    @property(Button)
    button1: Button = null!;

    @property(Label)
    buttonLabel1: Label = null!;

    @property(Button)
    button2: Button = null!;

    @property(Label)
    buttonLabel2: Label = null!;

    @property(Button)
    button3: Button = null!;

    @property(Label)
    buttonLabel3: Label = null!;

    @property(Sprite)
    bgSprite: Sprite | null = null;

    @property([SpriteFrame])
    bgList: SpriteFrame[] = [];

    private bgMap: Record<string, SpriteFrame> = {};

    @property(Sprite)
    dogSprite: Sprite | null = null;

    /**
     * 抢食物演出用小猫（Canvas 下 Sprite 节点，默认请在编辑器中隐藏并摆在右侧外；
     * 运行时由本组件接管位置与显隐）
     */
    @property(Sprite)
    catSprite: Sprite | null = null;

    /**
     * 追逐演出专用小狗（与 dogSprite 分离；默认隐藏，由 playDogRunRightAnimation 接管）
     */
    @property(Sprite)
    dogRunSprite: Sprite | null = null;

    /** 小猫移动路径的纵向本地坐标（与食物大致齐平，可按场景微调） */
    @property
    catStealPathY: number = -120;

    /** 相对父节点半宽的额外外移距离（越大越贴屏外） */
    @property
    catStealSideMargin: number = 160;

    /** 窜到中央耗时（秒），宜短以体现「突然」 */
    @property
    catStealDashInDuration: number = 0.1;

    /** 窜离中央耗时（秒） */
    @property
    catStealDashOutDuration: number = 0.11;

    /** 在中央停顿时间（秒） */
    @property
    catStealPauseDuration: number = 0.2;

    /** 医院外景小猫向右窜出屏外耗时（秒） */
    @property
    hospitalCatRunDuration: number = 0.8;

    /** 小狗向右追出屏外耗时（秒） */
    @property
    dogRunRightDuration: number = 1.2;

    @property([SpriteFrame])
    dogList: SpriteFrame[] = [];

    private dogMap: Record<string, SpriteFrame> = {};

    @property(Sprite)
    doctorSprite: Sprite | null = null;

    @property([SpriteFrame])
    doctorList: SpriteFrame[] = [];

    private doctorMap: Record<string, SpriteFrame> = {};

    @property(Sprite)
    oldDoctorSprite: Sprite | null = null;

    @property([SpriteFrame])
    oldDoctorList: SpriteFrame[] = [];

    private oldDoctorMap: Record<string, SpriteFrame> = {};

    @property(AudioSource)
    ambienceSource: AudioSource | null = null;

    @property(AudioSource)
    sfxSource: AudioSource | null = null;

    @property(AudioClip)
    soundGood: AudioClip | null = null;

    @property(AudioClip)
    soundBad: AudioClip | null = null;

    @property(AudioClip)
    dogWhimper: AudioClip | null = null;

    @property(AudioClip)
    dogGrowl: AudioClip | null = null;

    @property(AudioClip)
    dogEat: AudioClip | null = null;

    @property(AudioClip)
    ambience: AudioClip | null = null;

    @property(AudioClip)
    chapter_end: AudioClip | null = null;

    @property(AudioClip)
    opendoor: AudioClip | null = null;

    @property(AudioClip)
    yingying: AudioClip | null = null;

    private soundMap: Record<string, StorySoundEntry> = {};

    /** 便于按索引访问按钮与标签 */
    private get choiceButtons(): Button[] {
        return [this.button1, this.button2, this.button3];
    }

    private get choiceLabels(): Label[] {
        return [this.buttonLabel1, this.buttonLabel2, this.buttonLabel3];
    }

    /** 用于 scheduleOnce/unschedule 的稳定回调引用 */
    private readonly _delayedShowChoices = () => {
        this.showChoices();
    };

    onLoad() {
        this.bgMap = {
            street: this.bgList[0],
            corner: this.bgList[1],
            street_2: this.bgList[2],
            /** 与 street_2 同图：医院外景/关门医院叙事用 */
            closed_hospital: this.bgList[2],
            hospital_outside: this.bgList[3],
            hospital_inside: this.bgList[4],
            hospital_inside_2: this.bgList[5],
            hospital_wall: this.bgList[6]

        };

        this.dogMap = {
            blood: this.dogList[0],
            angry: this.dogList[1],
            eat: this.dogList[2],
            not_eat: this.dogList[3],
            full: this.dogList[4],
            touch: this.dogList[5],
            hug: this.dogList[6],
            hug_unconfortable: this.dogList[7],
            chuli: this.dogList[8],
            bighand: this.dogList[9],
            hug_home: this.dogList[10],
            baoza_3: this.dogList[11],
            baoza_1: this.dogList[16],
            baoza_2: this.dogList[17],
            hurt_2: this.dogList[12],
            hotdog: this.dogList[13],
            walk: this.dogList[14],
            hug_2: this.dogList[15],
        };

        this.doctorMap = {
            chujian: this.doctorList[0],
            check: this.doctorList[1],
            baoza: this.doctorList[2],
            speak: this.doctorList[3],
            aida: this.doctorList[4],
            after_check: this.doctorList[5],
            after_check_talk: this.doctorList[6],
        };

        this.oldDoctorMap = {
            jinmen: this.oldDoctorList[0],
            wunai: this.oldDoctorList[1],
            weixiao: this.oldDoctorList[2],
        };

        this.soundMap = {
            street_night: { clip: this.ambience, volume: 0.1 },
            chapter_end: { clip: this.chapter_end, volume: 1 },
            dog_whimper: { clip: this.dogWhimper, volume: 2 },
            dog_growl: { clip: this.dogGrowl, volume: 2 },
            dog_eat: { clip: this.dogEat, volume: 2 },
            yingying: { clip: this.yingying, volume: 2 },
            good: { clip: this.soundGood, volume: 0.4 },
            bad: { clip: this.soundBad, volume: 0.45 },

            opendoor: { clip: this.opendoor, volume: 0.5 },
        };

        this.endingIconMap = {
            cold: this.endingIconList[0],
            hurt: this.endingIconList[1],
            bye: this.endingIconList[2],
            soft: this.endingIconList[3],
            goodman: this.endingIconList[4],
            sashoumei: this.endingIconList[5],
            baoza_1: this.endingIconList[6],
            baoza_2: this.endingIconList[7],
            despair: this.endingIconList[8],
            wait: this.endingIconList[9],
            ihaveadog: this.endingIconList[10],
        };

        // 在代码里绑定点击，统一走 onClickChoice(index)
        const buttons = this.choiceButtons;
        for (let i = 0; i < buttons.length; i++) {
            const index = i;
            buttons[i].node.on(Button.EventType.CLICK, () => this.onClickChoice(index), this);
        }

        // 只允许点击 nextNode 推进文本（按钮点击不推进）
        this.nextNode.on(Node.EventType.TOUCH_END, this.onClickNext, this);

        if (this.endingRestartButton) {
            this.endingRestartButton.node.on(Button.EventType.CLICK, this.onClickEndingRestart, this);
        }

        if (this.endingRetryButton) {
            this.endingRetryButton.node.on(Button.EventType.CLICK, this.onClickEndingRetry, this);
        }

        if (this.confirmDogNameButton) {
            this.confirmDogNameButton.node.on(
                Button.EventType.CLICK,
                this.onConfirmDogName,
                this,
            );
        }

        if (this.nameInputPanel) {
            this.nameInputPanel.active = false;
        }

        this.initCatStealNode();
        this.initDogRunSprite();
    }

    start() {
        view.setDesignResolutionSize(1080, 1920, ResolutionPolicy.FIXED_HEIGHT);
        this.setupResponsiveLayout();
        // 进入游戏时从 scene1 开始（环境音由 scene 的 ambient 数据驱动）
        this.loadScene('scene1');
    }

    /**
     * 竖屏 H5 响应式：背景铺满、结局卡固定尺寸居中
     * （StoryLabel 保持在编辑器 BottomPanel 下，不由代码改 parent）
     */
    private setupResponsiveLayout() {
        if (this._responsiveLayoutReady) {
            return;
        }
        this._responsiveLayoutReady = true;

        this.setupBgCoverClip();

        if (this.endingPanel) {
            const n = this.endingPanel;
            const tf = n.getComponent(UITransform) ?? n.addComponent(UITransform);
            tf.setContentSize(760, 1100);
            tf.setAnchorPoint(0.5, 0.5);
            let w = n.getComponent(Widget);
            if (!w) {
                w = n.addComponent(Widget);
            }
            w.isAlignLeft = false;
            w.isAlignRight = false;
            w.isAlignTop = false;
            w.isAlignBottom = false;
            w.isAlignHorizontalCenter = true;
            w.isAlignVerticalCenter = true;
            w.horizontalCenter = 0;
            w.verticalCenter = 0;
            w.alignMode = Widget.AlignMode.ON_WINDOW_RESIZE;
            w.updateAlignment();
        }
    }

    /**
     * 加载指定 id 的场景：
     * - 重置 currentLineIndex / isTypingFinished
     * - 显示首步（若传入 jumpStepIndex 则跳到该步）
     * - 隐藏所有按钮（choices 延迟到文本结束后再显示）
     */
    loadScene(sceneId: string, jumpStepIndex?: number) {
        // 切 scene 时，取消可能存在的延迟展示按钮任务
        this.unschedule(this._delayedShowChoices);

        // 切换场景时停止所有效果音（不影响环境音）
        if (this.sfxSource) {
            this.sfxSource.stop();
            this.sfxSource.clip = null;
        }

        const data = storyData[sceneId];
        if (!data) {
            console.warn(`[GameManager] 未找到场景: ${sceneId}`);
            return;
        }

        this.currentSceneId = sceneId;

        if (sceneId === 'c2_get_baoza_1') {
            this.currentDogVariant = 'baoza_1';
        } else if (sceneId === 'c2_get_baoza_2') {
            this.currentDogVariant = 'baoza_2';
        }

        this.currentLineIndex = 0;
        this.isTypingFinished = false;
        this.isShowingChoices = false;

        const steps = data.steps;
        this.storyLabel.string = this.replaceVariables(steps[0]?.text ?? '');
        this.storyLabel.node.active = true;
        this.updateBG(data.bg);
        this.updateDog(
            data.dog,
            data.dogPos,
            data.dogScale,
            data.dogScaleX,
            data.dogScaleY,
        );
        this.updateDoctor(
            data.doctor,
            data.doctorPos,
            data.doctorScale,
            data.doctorScaleX,
            data.doctorScaleY,
        );
        this.updateOldDoctor(
            data.olddoctor,
            data.olddoctorPos,
            data.olddoctorScale,
            data.olddoctorScaleX,
            data.olddoctorScaleY,
        );

        // 环境音：仅当场景配置了 ambient 时切换（未配置则保持当前环境音持续播放）
        if (data.ambient === 'none') {
            // 停止环境音
            if (this.ambienceSource) {
                this.ambienceSource.stop();
                this.ambienceSource.clip = null;
            }
        } else if (data.ambient) {
            this.playAmbience(data.ambient);
        }

        // 播放场景进入音效
        if (data.sounds) {
            data.sounds.forEach((name) => {
                const sound = this.soundMap[name];
                if (sound) {
                    this.playSFX(sound.clip, sound.volume);
                }
            });
        }

        if (jumpStepIndex === undefined) {
            this.playStep(steps[0]);
        }

        // 文本未结束前必须隐藏按钮
        this.hideAllChoices();
        this.nextNode.active = true;
        if (this.chapterButton) {
            this.chapterButton.active = false;
        }
        if (this.endingPanel) {
            Tween.stopAllByTarget(this.endingPanel);
            const endOp = this.endingPanel.getComponent(UIOpacity);
            if (endOp) {
                Tween.stopAllByTarget(endOp);
            }
            this.endingPanel.setScale(1, 1, 1);
            this.endingPanel.active = false;
        }
        if (this.nameInputPanel) {
            this.nameInputPanel.active = false;
        }

        this.resetCatStealForSceneLoad();
        this.resetDogRunForSceneLoad();

        if (jumpStepIndex !== undefined) {
            this.applySceneLineJump(data, jumpStepIndex);
        }

        const activeIdx =
            jumpStepIndex !== undefined
                ? Math.max(0, Math.min(jumpStepIndex | 0, steps.length - 1))
                : 0;
        const activeStep = steps[activeIdx];
        if (
            activeStep &&
            (activeStep.text ?? '') === '' &&
            activeStep.ending
        ) {
            this.unschedule(this._delayedShowChoices);
            this.currentLineIndex = activeIdx;
            this.isTypingFinished = true;
            this.isShowingChoices = true;
            this.hideAllChoices();
            this.showChoices();
        }
    }

    /**
     * 在同一场景数据内跳到指定 step；若在末尾则走 tryShowChoices 延迟出选项
     */
    private applySceneLineJump(data: StoryScene, jumpIndex: number) {
        const steps = data.steps;
        const n = steps.length;
        if (n === 0) {
            return;
        }
        const idx = Math.max(0, Math.min(jumpIndex | 0, n - 1));
        this.currentLineIndex = idx;
        this.playStep(steps[idx]);
        if (idx === n - 1) {
            this.isTypingFinished = true;
            this.isShowingChoices = false;
            this.tryShowChoices();
        } else {
            this.isTypingFinished = false;
            this.isShowingChoices = false;
            this.nextNode.active = true;
        }
    }

    getBg(name: string): SpriteFrame | null {
        return this.bgMap[name] || null;
    }

    updateBG(name: string) {
        const sf = this.getBg(name);
        if (sf && this.bgSprite) {
            this.bgSprite.spriteFrame = sf;
            this._applyBgCoverNoStretch();
        }
    }

    /**
     * 背景专用：父节点 BGClip 用 Widget 铺满屏幕仅作裁剪区；Sprite 本身不等比拉伸，只做 cover 等比 scale。
     */
    private setupBgCoverClip() {
        if (!this.bgSprite) {
            return;
        }
        const canvas = this.node;
        const bgNode = this.bgSprite.node;

        const wRm = bgNode.getComponent(Widget);
        if (wRm) {
            wRm.destroy();
        }

        let clip = canvas.getChildByName('BGClip');
        if (!clip) {
            clip = new Node('BGClip');
            canvas.insertChild(clip, 0);
            const cTf = clip.addComponent(UITransform);
            cTf.setAnchorPoint(0.5, 0.5);
            const cW = clip.addComponent(Widget);
            cW.isAlignTop = true;
            cW.isAlignBottom = true;
            cW.isAlignLeft = true;
            cW.isAlignRight = true;
            cW.isAlignHorizontalCenter = false;
            cW.isAlignVerticalCenter = false;
            cW.top = 0;
            cW.bottom = 0;
            cW.left = 0;
            cW.right = 0;
            cW.alignMode = Widget.AlignMode.ON_WINDOW_RESIZE;
            const mask = clip.addComponent(Mask);
            // cc.Mask.Type.RECT：按父 UITransform 矩形裁剪（与引擎枚举值 0 一致）
            mask.type = 0;
            cW.updateAlignment();
        }

        if (bgNode.parent !== clip) {
            bgNode.setParent(clip);
        }
        bgNode.setPosition(0, 0, 0);
    }

    /** 类似 CSS background-size: cover：等比放大、居中；超出由父级 BGClip + Mask 裁剪 */
    private _applyBgCoverNoStretch() {
        if (!this.bgSprite?.spriteFrame) {
            return;
        }
        const parentUi = this.bgSprite.node.parent?.getComponent(UITransform);
        if (!parentUi) {
            return;
        }
        const frame = this.bgSprite.spriteFrame;
        const pw = parentUi.width;
        const ph = parentUi.height;
        const fw = frame.width;
        const fh = frame.height;
        if (fw <= 0 || fh <= 0) {
            return;
        }
        const coverScale = Math.max(pw / fw, ph / fh);
        const ui = this.bgSprite.node.getComponent(UITransform);
        if (ui) {
            ui.setContentSize(fw, fh);
        }
        this.bgSprite.node.setPosition(0, 0, 0);
        this.bgSprite.node.setScale(coverScale, coverScale, 1);
    }

    updateDog(
        name: string,
        pos?: { x: number; y: number },
        scale?: number,
        scaleX?: number,
        scaleY?: number,
    ) {
        if (!this.dogSprite) return;

        if (name === 'current') {
            name = this.currentDogVariant;
        }

        const sf = this.dogMap[name];

        if (!sf) {
            this.dogSprite.node.active = false;
            return;
        }

        this.dogSprite.node.active = true;
        this.dogSprite.spriteFrame = sf;

        if (pos) {
            this.dogSprite.node.setPosition(pos.x, pos.y);
        }

        if (scaleX !== undefined || scaleY !== undefined) {
            const n = this.dogSprite.node;
            const s = n.scale;
            const sx = scaleX !== undefined ? scaleX : scale !== undefined ? scale : s.x;
            const sy = scaleY !== undefined ? scaleY : scale !== undefined ? scale : s.y;
            n.setScale(sx, sy, 1);
        } else if (scale !== undefined) {
            this.dogSprite.node.setScale(scale, scale, 1);
        }
    }

    updateDoctor(
        name?: string,
        pos?: { x: number; y: number },
        scale?: number,
        scaleX?: number,
        scaleY?: number,
    ) {
        if (!this.doctorSprite) return;

        this.doctorSprite.node.setPosition(0, 0);
        this.doctorSprite.node.setScale(1, 1, 1);

        const sf = name != null ? this.doctorMap[name] : undefined;

        if (!sf) {
            this.doctorSprite.node.active = false;
            return;
        }

        this.doctorSprite.node.active = true;
        this.doctorSprite.spriteFrame = sf;

        if (pos) {
            this.doctorSprite.node.setPosition(pos.x, pos.y);
        }

        if (scaleX !== undefined || scaleY !== undefined) {
            const n = this.doctorSprite.node;
            const s = n.scale;
            const sx = scaleX !== undefined ? scaleX : scale !== undefined ? scale : s.x;
            const sy = scaleY !== undefined ? scaleY : scale !== undefined ? scale : s.y;
            n.setScale(sx, sy, 1);
        } else if (scale !== undefined) {
            this.doctorSprite.node.setScale(scale, scale, 1);
        }
    }

    updateOldDoctor(
        name?: string,
        pos?: { x: number; y: number },
        scale?: number,
        scaleX?: number,
        scaleY?: number,
    ) {
        if (!this.oldDoctorSprite) return;

        this.oldDoctorSprite.node.setPosition(0, 0);
        this.oldDoctorSprite.node.setScale(1, 1, 1);

        const sf = name != null ? this.oldDoctorMap[name] : undefined;

        if (!sf) {
            this.oldDoctorSprite.node.active = false;
            return;
        }

        this.oldDoctorSprite.node.active = true;
        this.oldDoctorSprite.spriteFrame = sf;

        if (pos) {
            this.oldDoctorSprite.node.setPosition(pos.x, pos.y);
        }

        if (scaleX !== undefined || scaleY !== undefined) {
            const n = this.oldDoctorSprite.node;
            const s = n.scale;
            const sx = scaleX !== undefined ? scaleX : scale !== undefined ? scale : s.x;
            const sy = scaleY !== undefined ? scaleY : scale !== undefined ? scale : s.y;
            n.setScale(sx, sy, 1);
        } else if (scale !== undefined) {
            this.oldDoctorSprite.node.setScale(scale, scale, 1);
        }
    }

    private getStoryProgressLength(data: StoryScene): number {
        return data.steps.length;
    }

    private getEffectiveChoices(data: StoryScene): StoryChoice[] {
        return data.steps[this.currentLineIndex]?.choices ?? [];
    }

    private getEffectiveEnding(data: StoryScene): StoryEnding | undefined {
        return data.steps[this.currentLineIndex]?.ending;
    }

    replaceVariables(text: string): string {
        return text.replace(/\{dogName\}/g, this.dogName || '小狗');
    }

    /** 弹出小狗命名面板；确认后由 onConfirmDogName 展示结局卡 */
    showDogNameInput() {
        this.hideAllChoices();
        this.nextNode.active = false;
        if (this.chapterButton) {
            this.chapterButton.active = false;
        }
        if (this.endingPanel) {
            this.endingPanel.active = false;
        }
        if (this.dogNameInput) {
            this.dogNameInput.string = this.dogName;
        }
        if (this.nameInputPanel) {
            this.nameInputPanel.active = true;
        }
    }

    private hideDogNameInput() {
        if (this.nameInputPanel) {
            this.nameInputPanel.active = false;
        }
    }

    onConfirmDogName() {
        const raw = this.dogNameInput?.string?.trim() ?? '';
        this.dogName = raw || '小狗';
        this.hideDogNameInput();

        const data = storyData[this.currentSceneId];
        const ending = data ? this.getEffectiveEnding(data) : undefined;
        if (ending) {
            this.showEndingCard(ending);
        }
    }

    /**
     * 应用当前场景下某一 StoryStep 的文案与可选覆盖（bg / dog / doctor / 音效 / event）
     */
    playStep(step: StoryStep) {
        const data = storyData[this.currentSceneId];
        if (!data) {
            return;
        }
        if (this.isBottomPanelInChoiceMode) {
            this._setBottomPanelTextMode();
        }
        this.storyLabel.string = this.replaceVariables(step.text ?? '');
        if (step.bg !== undefined && step.bg !== '') {
            this.updateBG(step.bg);
        }
        if (step.dog !== undefined) {
            this.updateDog(
                step.dog,
                step.dogPos ?? data.dogPos,
                step.dogScale ?? data.dogScale,
                step.dogScaleX ?? data.dogScaleX,
                step.dogScaleY ?? data.dogScaleY,
            );
            if (step.dog === 'baoza_3') {
                this.currentDogVariant = 'baoza_3';
            }
        }
        if (step.doctor !== undefined) {
            this.updateDoctor(
                step.doctor,
                step.doctorPos ?? data.doctorPos,
                step.doctorScale ?? data.doctorScale,
                step.doctorScaleX ?? data.doctorScaleX,
                step.doctorScaleY ?? data.doctorScaleY,
            );
        }
        if (step.olddoctor !== undefined) {
            this.updateOldDoctor(
                step.olddoctor,
                step.olddoctorPos ?? data.olddoctorPos,
                step.olddoctorScale ?? data.olddoctorScale,
                step.olddoctorScaleX ?? data.olddoctorScaleX,
                step.olddoctorScaleY ?? data.olddoctorScaleY,
            );
        }
        if (step.sound) {
            const sound = this.soundMap[step.sound];
            if (sound) {
                this.playSFX(sound.clip, sound.volume);
            }
        }
        if (step.event?.hideDog && this.dogSprite) {
            this.dogSprite.node.active = false;
        }
    }

    playSFX(clip: AudioClip | null, volume: number = 0.5) {
        if (!clip || !this.sfxSource) return;

        this.sfxSource.stop();
        this.sfxSource.clip = clip;
        this.sfxSource.volume = volume;
        this.sfxSource.loop = false;
        this.sfxSource.play();
    }

    /** H5 触觉反馈；不支持 `navigator.vibrate` 时静默跳过。后续可在结局卡、小猫演出等处传入不同 duration */
    playHaptic(duration: number = 10) {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
            navigator.vibrate(duration);
        }
    }

    playAmbience(key: string) {
        if (!this.ambienceSource) return;

        const sound = this.soundMap[key];
        if (!sound?.clip) return;

        this.ambienceSource.stop();
        this.ambienceSource.clip = sound.clip;
        this.ambienceSource.loop = true;
        this.ambienceSource.volume = sound.volume;
        this.ambienceSource.play();
    }

    /**
     * 用户点击第 index 个可见按钮（0、1、2）时调用，跳转到对应选项的 next 场景
     */
    onClickChoice(index: number) {
        const data = storyData[this.currentSceneId];
        if (!data) {
            return;
        }

        const choice = this.getEffectiveChoices(data)[index];
        if (!choice) {
            return;
        }

        this.loadScene(choice.next);

        // 在切场景之后播放（loadScene 开头会 stop SFX，若先播 emotion 会被立刻切断）
        if (choice.emotion === 'good') {
            const sound = this.soundMap['good'];
            if (sound) {
                this.playSFX(sound.clip, sound.volume);
            }
        } else if (choice.emotion === 'bad') {
            const sound = this.soundMap['bad'];
            if (sound) {
                this.playSFX(sound.clip, sound.volume);
            }
        }
    }

    /**
     * 点击 nextNode 推进文本（每次只推进一行，不做打字机效果）
     */
    onClickNext() {
        if (this.isClickLocked) {
            return;
        }

        this.isClickLocked = true;
        this.scheduleOnce(() => {
            this.isClickLocked = false;
        }, 0.25);

        // 已经在显示选项流程中时，不再响应推进点击
        if (this.isShowingChoices) {
            return;
        }

        if (this.isCatStealAnimating) {
            return;
        }

        if (this.isDogRunAnimating) {
            return;
        }

        const data = storyData[this.currentSceneId];
        if (!data) {
            return;
        }

        const totalLines = this.getStoryProgressLength(data);
        if (totalLines === 0) {
            return;
        }

        if (this.currentLineIndex >= totalLines - 1) {
            this.tryShowChoices();
            return;
        }
        const newIndex = this.currentLineIndex + 1;
        const nextStep = data.steps[newIndex];
        if (nextStep.event?.playCatAnimation) {
            this.playCatStealAnimation(() => {
                this.currentLineIndex = newIndex;
                this.playStep(nextStep);
                this.nextNode.active = true;
                this.playHaptic();
                if (!nextStep.event?.deferChoices) {
                    this.tryShowChoices();
                }
            });
            return;
        }
        if (nextStep.event?.playHospitalCatRun) {
            this.playHospitalCatRunAnimation(() => {
                this.currentLineIndex = newIndex;
                this.playStep(nextStep);
                this.nextNode.active = true;
                this.playHaptic();
                if (!nextStep.event?.deferChoices) {
                    this.tryShowChoices();
                }
            });
            return;
        }
        if (nextStep.event?.playDogRunRight) {
            this.currentLineIndex = newIndex;
            this.playStep(nextStep);
            this.nextNode.active = true;
            this.playHaptic();
            this.playDogRunRightAnimation();
            if (!nextStep.event?.deferChoices) {
                this.tryShowChoices();
            }
            return;
        }
        this.currentLineIndex = newIndex;
        this.playStep(nextStep);
        this.nextNode.active = true;
        this.playHaptic();
        if (!nextStep.event?.deferChoices) {
            this.tryShowChoices();
        }
    }

   

    /**
     * 当且仅当已到最后一步时，触发一次延迟显示选项 / 结局卡
     */
    private tryShowChoices() {
        if (this.isShowingChoices) {
            return;
        }

        const data = storyData[this.currentSceneId];
        if (!data) {
            return;
        }

        const totalLines = this.getStoryProgressLength(data);
        if (totalLines === 0) {
            return;
        }

        if (this.currentLineIndex === totalLines - 1) {
            this.isTypingFinished = true;
            this.isShowingChoices = true;
            this.unschedule(this._delayedShowChoices);
            this.scheduleOnce(this._delayedShowChoices, 0.8);
        }
    }

    /** 编辑器中 Cat 节点默认隐藏并摆在右侧外；运行时同步到路径起点 */
    private initCatStealNode() {
        if (!this.catSprite) {
            return;
        }
        const path = this._getCatStealPath();
        this.catSprite.node.setPosition(path.start);
        this.catSprite.node.active = false;
    }

    /** 切换场景时停止小猫 tween 并收回屏幕外 */
    private resetCatStealForSceneLoad() {
        if (this.catSprite) {
            Tween.stopAllByTarget(this.catSprite.node);
            this.catSprite.node.setPosition(this._getCatStealPath().start);
            this.catSprite.node.active = false;
        }
        this.isCatStealAnimating = false;
    }

    /** 编辑器中 DogRun 节点默认隐藏；运行时同步到追逐起点 */
    private initDogRunSprite() {
        if (!this.dogRunSprite) {
            return;
        }
        const node = this.dogRunSprite.node;
        node.setPosition(0, -520, 0);
        node.active = false;
    }

    /** 切换场景时停止小狗追逐 tween 并隐藏 */
    private resetDogRunForSceneLoad() {
        if (this.dogRunSprite) {
            Tween.stopAllByTarget(this.dogRunSprite.node);
            this.dogRunSprite.node.setPosition(0, -520, 0);
            this.dogRunSprite.node.active = false;
        }
        this.isDogRunAnimating = false;
    }

    /** 抢食 / 医院小猫演出共用：锁定点击并隐藏选项 */
    private _beginCatSpriteAnimation() {
        this.isCatStealAnimating = true;
        this.hideAllChoices();
        this.nextNode.active = false;
    }

    /** 小猫抢食物：右 → 中（停 0.2s）→ 左，结束后 onComplete */
    playCatStealAnimation(onComplete?: () => void) {
        if (!this.catSprite) {
            onComplete?.();
            return;
        }

        Tween.stopAllByTarget(this.catSprite.node);
        this._beginCatSpriteAnimation();

        const node = this.catSprite.node;
        const path = this._getCatStealPath();
        node.setPosition(path.start);
        node.active = true;

        const dIn = this.catStealDashInDuration;
        const dPause = this.catStealPauseDuration;
        const dOut = this.catStealDashOutDuration;

        tween(node)
            .to(dIn, { position: path.center }, { easing: easing.quadIn })
            .delay(dPause)
            .to(dOut, { position: path.end }, { easing: easing.quadIn })
            .call(() => {
                node.active = false;
                this.isCatStealAnimating = false;
                onComplete?.();
            })
            .start();
    }

    /** 医院外景：小猫从屏幕中间偏左快速窜向右侧屏外，结束后 onComplete */
    playHospitalCatRunAnimation(onComplete?: () => void) {
        if (!this.catSprite) {
            onComplete?.();
            return;
        }

        Tween.stopAllByTarget(this.catSprite.node);
        this._beginCatSpriteAnimation();

        const node = this.catSprite.node;
        const startPos = new Vec3(50, -315, 0);
        const endPos = new Vec3(1200, -315, 0);
        node.setPosition(startPos);
        node.setScale(-0.5, 0.5, 1);
        node.active = true;

        tween(node)
            .to(this.hospitalCatRunDuration, { position: endPos }, { easing: easing.quadOut })
            .call(() => {
                node.setScale(1, 1, 1);
                node.active = false;
                this.isCatStealAnimating = false;
                onComplete?.();
            })
            .start();
    }

    /** 小狗从屏幕中央向右追出屏外（与文案同步播放，不阻塞 playStep） */
    playDogRunRightAnimation() {
        if (!this.dogRunSprite) {
            return;
        }

        Tween.stopAllByTarget(this.dogRunSprite.node);
        this.isDogRunAnimating = true;

        const node = this.dogRunSprite.node;
        const startPos = new Vec3(0, -520, 0);
        const endPos = new Vec3(1300, -520, 0);
        node.setPosition(startPos);
        node.active = true;

        tween(node)
            .to(this.dogRunRightDuration, { position: endPos }, { easing: easing.quadOut })
            .call(() => {
                node.setPosition(startPos);
                node.active = false;
                this.isDogRunAnimating = false;
            })
            .start();
    }

    private _getCatStealPath(): { start: Vec3; center: Vec3; end: Vec3 } {
        const halfW = this._getCatPathParentHalfWidth();
        const m = this.catStealSideMargin;
        const y = this.catStealPathY;
        return {
            start: new Vec3(halfW + m, y, 0),
            center: new Vec3(0, y, 0),
            end: new Vec3(-halfW - m, y, 0),
        };
    }

    private _getCatPathParentHalfWidth(): number {
        if (!this.catSprite) {
            return view.getVisibleSize().width * 0.5;
        }
        const parent = this.catSprite.node.parent;
        const ui = parent?.getComponent(UITransform);
        if (ui) {
            return ui.width * 0.5;
        }
        return view.getVisibleSize().width * 0.5;
    }

    /** 仅渲染当前场景的选项按钮（不含结局/小猫分支逻辑） */
    private showChoiceButtonsOnly() {
        if (!this.isBottomPanelInChoiceMode) {
            this._setBottomPanelChoiceMode();
        }

        const data = storyData[this.currentSceneId];
        if (!data) {
            return;
        }

        const choices = this.getEffectiveChoices(data);
        const maxSlots = 3;

        for (let i = 0; i < maxSlots; i++) {
            const btn = this.choiceButtons[i];
            const lbl = this.choiceLabels[i];
            const choice = choices[i];

            if (choice) {
                btn.node.active = true;
                lbl.string = this.replaceVariables(choice.text);
            } else {
                btn.node.active = false;
                lbl.string = '';
            }
        }

        this.nextNode.active = false;
    }

    /** 结局卡主按钮：有 continue 则跳转指定场景，否则从 scene1 重开 */
    onClickEndingRestart() {
        const data = storyData[this.currentSceneId];
        const ending = data ? this.getEffectiveEnding(data) : undefined;
        const cont = ending?.continue;

        if (this.endingPanel) {
            Tween.stopAllByTarget(this.endingPanel);
            const endOp = this.endingPanel.getComponent(UIOpacity);
            if (endOp) {
                Tween.stopAllByTarget(endOp);
            }
            this.endingPanel.active = false;
        }
        this.restoreGameplayUiAfterEnding();

        if (cont) {
            if (cont.stepIndex !== undefined) {
                this.loadScene(cont.scene, cont.stepIndex);
            } else {
                this.loadScene(cont.scene);
            }
            return;
        }
        this.loadScene('scene1');
    }

    /** 结局卡「剧情回溯」：关面板并 loadScene 到指定句 / step */
    onClickEndingRetry() {
        const data = storyData[this.currentSceneId];
        const ending = data ? this.getEffectiveEnding(data) : undefined;
        const retry = ending?.retry;
        if (!retry) {
            return;
        }

        if (this.endingPanel) {
            Tween.stopAllByTarget(this.endingPanel);
            const endOp = this.endingPanel.getComponent(UIOpacity);
            if (endOp) {
                Tween.stopAllByTarget(endOp);
            }
            this.endingPanel.active = false;
        }
        this.restoreGameplayUiAfterEnding();

        if (retry.stepIndex !== undefined) {
            this.loadScene(retry.scene, retry.stepIndex);
        } else {
            this.loadScene(retry.scene);
        }
    }

    /** 结局弹窗关闭后恢复主界面文案 / 点击区（loadScene 也会再次保证可见） */
    private restoreGameplayUiAfterEnding() {
        if (this.storyLabel) {
            this.storyLabel.node.active = true;
        }
        if (this.nextNode) {
            this.nextNode.active = true;
        }
    }

    /** 展示分支结局卡 UI */
    showEndingCard(ending: StoryEnding) {
        this.hideDogNameInput();
        this.nextNode.active = false;
        this.hideAllChoices();
        this._hideBottomPanelTextUi();
        if (this.chapterButton) {
            this.chapterButton.active = false;
        }

        if (this.endingPanel) {
            const panel = this.endingPanel;
            Tween.stopAllByTarget(panel);
            let uiOp = panel.getComponent(UIOpacity);
            if (!uiOp) {
                uiOp = panel.addComponent(UIOpacity);
            }
            Tween.stopAllByTarget(uiOp);
            uiOp.opacity = 0;
            panel.setScale(0.95, 0.95, 1);
            panel.active = true;

            tween(uiOp)
                .to(0.2, { opacity: 255 }, { easing: easing.quadOut })
                .start();
            tween(panel)
                .to(
                    0.2,
                    { scale: new Vec3(1, 1, 1) },
                    { easing: easing.quadOut },
                )
                .start();
        }
        if (this.endingTitleLabel) {
            this.endingTitleLabel.string = this.replaceVariables(ending.title);
        }
        if (this.endingDescLabel) {
            this.endingDescLabel.string = this.replaceVariables(ending.desc);
        }
        if (this.endingIcon) {
            const sf =
                ending.icon != null && ending.icon !== ''
                    ? this.endingIconMap[ending.icon]
                    : undefined;
            if (sf) {
                this.endingIcon.node.active = true;
                this.endingIcon.spriteFrame = sf;
            } else {
                this.endingIcon.node.active = false;
            }
        }


        if (this.endingRestartButton) {
            this.endingRestartButton.node.active = true;
            this._setEndingRestartLabel(
                ending.continue ? ending.continue.text : '重玩',
            );
        }

        if (this.endingRetryButton) {
            if (ending.retry) {
                this.endingRetryButton.node.active = true;
                if (this.endingRetryLabel) {
                    this.endingRetryLabel.string = ending.retry.text;
                }
            } else {
                this.endingRetryButton.node.active = false;
                if (this.endingRetryLabel) {
                    this.endingRetryLabel.string = '';
                }
            }
        }
    }

    /** 结局面板主按钮文案（子节点 Label，无需改场景结构） */
    private _setEndingRestartLabel(text: string) {
        if (!this.endingRestartButton) {
            return;
        }
        const label = this.endingRestartButton.node.getComponentInChildren(Label);
        if (label) {
            label.string = text;
        }
    }

    /**
     * 根据当前 scene 的 choices 动态显示按钮（最多 3 个）
     */
    showChoices() {
        const data = storyData[this.currentSceneId];
        if (!data) {
            return;
        }

        const choices = this.getEffectiveChoices(data);
        const ending = this.getEffectiveEnding(data);

        if (choices.length === 0) {
            this.hideAllChoices();
            if (ending) {
                if (ending.requiresDogName) {
                    this.showDogNameInput();
                } else {
                    this.showEndingCard(ending);
                }
                this.nextNode.active = false;
                return;
            }
            if (this.currentSceneId === 'chapter_end' || this.currentSceneId === 'chapter_end_2') {
                if (this.chapterButton) {
                    this.chapterButton.active = true;
                }
            }
            this.nextNode.active = false;
            return;
        }

        this.showChoiceButtonsOnly();
    }

    /** 隐藏所有按钮并清空按钮文字（用于文本未结束前） */
    private hideAllChoices() {
        const maxSlots = 3;
        for (let i = 0; i < maxSlots; i++) {
            this.choiceLabels[i].string = '';
        }
        this._setBottomPanelTextMode();
    }

    private static readonly BOTTOM_PANEL_BG_OPACITY_TEXT = 180;
    private static readonly BOTTOM_PANEL_BG_FADE_DURATION = 0.2;

    private _ensureBottomPanelBgOpacity(bg: Node): UIOpacity {
        let uiOp = bg.getComponent(UIOpacity);
        if (!uiOp) {
            uiOp = bg.addComponent(UIOpacity);
        }
        return uiOp;
    }

    private _stopBottomPanelBgTween(bg: Node) {
        Tween.stopAllByTarget(bg);
        const uiOp = bg.getComponent(UIOpacity);
        if (uiOp) {
            Tween.stopAllByTarget(uiOp);
        }
    }

    /** 文本播放：BottomPanel 显示 BG + StoryLabel，隐藏选项按钮 */
    private _setBottomPanelTextMode() {
        if (!this.bottomPanel) {
            return;
        }

        const fromChoice = this.isBottomPanelInChoiceMode;
        this.isBottomPanelInChoiceMode = false;

        this.bottomPanel.active = true;

        const bg = this.bottomPanel.getChildByName('BG');
        const story = this.bottomPanel.getChildByName('StoryLabel');

        if (story) {
            story.active = true;
        }
        if (bg) {
            const uiOp = this._ensureBottomPanelBgOpacity(bg);
            this._stopBottomPanelBgTween(bg);
            bg.active = true;
            if (fromChoice) {
                uiOp.opacity = 0;
                tween(uiOp)
                    .to(GameManager.BOTTOM_PANEL_BG_FADE_DURATION, {
                        opacity: GameManager.BOTTOM_PANEL_BG_OPACITY_TEXT,
                    })
                    .start();
            } else {
                uiOp.opacity = GameManager.BOTTOM_PANEL_BG_OPACITY_TEXT;
            }
        }

        this.button1.node.active = false;
        this.button2.node.active = false;
        this.button3.node.active = false;
    }

    /** 选项阶段：BottomPanel 显示按钮区，隐藏 BG + StoryLabel */
    private _setBottomPanelChoiceMode() {
        if (!this.bottomPanel || this.isBottomPanelInChoiceMode) {
            return;
        }

        this.isBottomPanelInChoiceMode = true;

        this.bottomPanel.active = true;

        const bg = this.bottomPanel.getChildByName('BG');
        const story = this.bottomPanel.getChildByName('StoryLabel');

        if (story) {
            story.active = false;
        }
        if (bg) {
            if (!bg.active) {
                const uiOp = this._ensureBottomPanelBgOpacity(bg);
                uiOp.opacity = 0;
            } else {
                const uiOp = this._ensureBottomPanelBgOpacity(bg);
                this._stopBottomPanelBgTween(bg);
                tween(uiOp)
                    .to(GameManager.BOTTOM_PANEL_BG_FADE_DURATION, { opacity: 0 })
                    .call(() => {
                        bg.active = false;
                    })
                    .start();
            }
        }
    }

    private _hideBottomPanelTextUi() {
        if (!this.bottomPanel) {
            return;
        }

        this.isBottomPanelInChoiceMode = false;
        this.bottomPanel.active = false;
    }
}
