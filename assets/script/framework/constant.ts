//宏定义脚本
export class constant {
    public static GAME_NAME = 'fruit';//游戏英文名字

    public static GAME_VERSION = '1.0.1';//游戏版本

    public static GAME_FRAME = 60;      //游戏当前帧率

    public static GAME_INIT_FRAME = 60; //游戏开发基础帧率

    public static GAME_NAME_CH = "切水果";//游戏中文名称

    //本地缓存
    public static LOCAL_CACHE = {
        PLAYER: 'player',               //玩家基础数据缓存，如金币砖石等信息，暂时由客户端存储，后续改由服务端管理
        SETTINGS: 'settings',           //设置相关，所有杂项都丢里面进去
        DATA_VERSION: 'dataVersion',    //数据版本
        ACCOUNT: 'account',                 //玩家账号
        // TMP_DATA: 'tmpData',             //临时数据，不会存储到云盘
        HISTORY: "history",                   //关卡通关数据
        BAG: "bag",                         //玩家背包，即道具列表，字典类型
    }

    //界面层级
    public static ZORDER = {
        DIALOG: 100,        //弹窗的Z序
        REWARD: 900,        //奖励的弹窗
        WAITING: 998,      //等待界面弹窗
        TIPS: 999           //提示框
    }

    //音效名称
    public static AUDIO_SOUND = {
        GAME_BGM: 'gameBGM',       //游戏背景音乐
        MAIN_PANEL_BGM: "mainPanelBGM", //主界面背景音乐
        DURIAN_FLY: 'durianFly',    //榴莲飞入循环
        DURIAN_EXPLODE: "durianExplode", //榴莲爆炸
        BOMB_FLY: "bombFly",        //炸弹飞入点燃循环
        BOMB_EXPLODE: "bombExplode", //炸弹爆炸
        LAUNCH_FRUIT: "launchFruit", //发射水果
        FRUIT_DROP: "fruitDrop",    //水果掉落
        BTN: "btn", //点击按钮
        COUNTDOWN: 'countdown',    //倒计时
        HIT: "hit",                //连击
        TIME_OVER: "timeOver",     //倒计时结束
        SETTLEMENT: "settlement",  //结算界面
        SETTLEMENT_SCORE: "settlementScore", //结算界面分数
        LINE: 'line', //刀光
        CUT_FRUIT_1: "cutFruit1", //切水果音效1
        CUT_FRUIT_2: "cutFruit2", //切水果音效2
    }

    //游戏模式
    public static GAME_MODE = {
        LIMIT_TIME: 0,          //限时模式  
        ENDLESS: 1,       //无尽模式
    }

    public static LIMIT_TIME = 60;//限时时间

    //游戏得分类型
    public static SCORE_TYPE = {
        NORMAL: 0,          //正常  
        HIT_COMBO: 1,       //连击  
        BOMB: 2,            //炸弹
        PRECISE_HIT: 3,     //精准击中
        HIT_SPECIAL: 4,       //击中特殊水果
        NO_HIT_FRUIT: 5         //未击中水果
    }

    public static DURIAN_FIRST_TIME = 50; //榴莲第一次飞入时间

    public static DURIAN_NEXT_TIME = 60; //榴莲下次飞入时间（秒）

    //水果类型
    public static FRUIT_TYPE = {
        NORMAL: 0,          //正常  
        BOMB: 1,            //炸弹
        SPECIAL: 2          //特殊水果
    }

    //游戏提示类型
    public static TIP_TYPE = {
        MORE_HIT: 0,//3个3个以上命中
        ACCURATE_HIT: 1,//精准命中
        SPECIAL_HIT_EXPLODE: 2,//连续命中后爆炸
        BOMB_HIT: 3//炸弹爆炸
    }

    //难度与时间的关系
    public static GAME_DIFFICULTY = [5, 15, 35, 60];

    //设计分辨率
    public static DESIGN_RESOLUTION = {
        WIDTH: 1280,
        HEIGHT: 720
    }

    //事件名字
    public static EVENT_NAME = {
        ON_GAME_START: "onGameStart",//游戏开始
        ON_GAME_END: "onGameEnd",//监听游戏结束
        ON_GAME_PAUSE: "onGamePause",//监听游戏暂停
        ON_GAME_RESUME: "onGameResume",//监听游戏恢复
        ON_GAME_STOP: "onGameStop",//监听游戏停止
        ON_GAME_SPEED_CHANGE: "onGameSpeedChange",//刷新游戏速度
        ON_SETTLEMENT_SHOW: "onSettlementShow",//如果游戏暂停则展示选择界面，否则选择结算界面
        ON_GET_SCORE: "onGetScore",//根据分数展示对应的得分提示
        ON_DURIAN_ENTER: "onDurianEnter",//监听榴莲飞入
        REFRESH_AUDIO_STATE: "refreshAudioState",//刷新按钮状态
    }

    //以西瓜为例，每层之间间隔0.4
    public static INTERVAL_PER_LAYER_DISTANCE = 0.4;

    //估算值，每层之间力相差15，往后每层加15
    public static INTERVAL_PER_LAYER_FORCE = 15;

    public static LOGIN_TIME = 0;

    public static I18_LANGUAGE = {
        ENGLISH: 'en',
        CHINESE: 'zh',
    }
}