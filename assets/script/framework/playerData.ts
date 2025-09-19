import { _decorator, Component } from "cc";
import { constant } from "./constant";
import { StorageManager } from "./storageManager";
//玩家数据脚本
const { ccclass, property } = _decorator;

@ccclass("playerData")
export class playerData extends Component {

    static _instance: playerData;

    static get instance () {
        if (this._instance) {
            return this._instance;
        }

        this._instance = new playerData();
        return this._instance;
    }

    public userId: string = '';
    public playerInfo: any = null;
    public history: any = null;
    public settings: any = null;
    public isNewBee: boolean = false; //默认非新手
    public dataVersion: string = '';
    public signInInfo: any = null; 
    public isLoadFinished: boolean = false;
    public serverTime: number = 0;
    public localTime: number = 0;
    public showCar: number = 0;
    public isComeFromBalance: boolean = false;

    public loadGlobalCache() {
        let userId = StorageManager.instance.getUserId();
        if (userId) {
            this.userId = userId;
        }
    }

    public loadFromCache() {
        //读取玩家基础数据
        this.playerInfo = this.loadDataByKey(constant.LOCAL_CACHE.PLAYER);
        this.history = this.loadDataByKey(constant.LOCAL_CACHE.HISTORY);
        this.settings = this.loadDataByKey(constant.LOCAL_CACHE.SETTINGS);
    }

    public loadDataByKey (keyName: any) {
        let ret = {};
        let str = StorageManager.instance.getConfigData(keyName);
        if (str) {
            try {
                ret = JSON.parse(str);
            } catch (e) {
                ret = {};
            }
        } 
        
        return ret;
    }

    /**
     * 生成玩家数据
     * @param loginData 
     */
    public createPlayerInfo(loginData?:any) {
        this.playerInfo = {};
        this.playerInfo.diamond = 0; //钻石总数
        this.playerInfo.gold = 0; //金币总数
        this.playerInfo.heart = 0; //爱心总数
        this.playerInfo.level = 1;  //关卡
        this.playerInfo.fishingLevel = 1;//钓鱼等级
        this.playerInfo.gardenLevel = 1;//花园等级
        this.playerInfo.farmlandLevel = 1;//农田等级
        this.playerInfo.createDate = new Date(); //记录创建时间
        this.playerInfo.dictBuyTask = {};
        this.playerInfo.signInInfo = {};//七日签到

        this.isNewBee = true; //区分新老玩家

        if (loginData) {
            for (let key in loginData) {
                this.playerInfo[key] = loginData[key];
            }
        }

        // if (!this.playerInfo.avatarUrl) {
        //     //随机个头像给他
        // }

        // this.playerInfo.dictTask = this.createRandTask();
        // this.playerInfo.taskDate = new Date(); //任务创建时间
        this.savePlayerInfoToLocalCache();
    }

    /**
     * 生成随机账户
     * @returns
     */
    public generateRandomAccount () {
        this.userId = `${Date.now()}${0 | (Math.random() * 1000, 10)}`;
        StorageManager.instance.setUserId(this.userId);
    }


    public saveAccount(userId: any) {
        this.userId = userId;
        StorageManager.instance.setUserId(userId);
    }

    /**
     * 保存玩家数据
     */
    public savePlayerInfoToLocalCache() {
        StorageManager.instance.setConfigData(constant.LOCAL_CACHE.PLAYER, JSON.stringify(this.playerInfo));
    }

    /**
     * 当数据同步完毕，即被覆盖的情况下，需要将数据写入到本地缓存，以免数据丢失
     */
    public saveAll() {
        StorageManager.instance.setConfigDataWithoutSave(constant.LOCAL_CACHE.PLAYER, JSON.stringify(this.playerInfo));
        StorageManager.instance.setConfigDataWithoutSave(constant.LOCAL_CACHE.HISTORY, JSON.stringify(this.history));
        StorageManager.instance.setConfigDataWithoutSave(constant.LOCAL_CACHE.SETTINGS, JSON.stringify(this.settings));
        // StorageManager.instance.setConfigDataWithoutSave(constant.LOCAL_CACHE.BAG, JSON.stringify(this.bag));
        StorageManager.instance.setConfigData(constant.LOCAL_CACHE.DATA_VERSION, this.dataVersion);
    }

    /**
     * 更新用户信息
     * 例如钻石，金币，道具
     * @param {String} key
     * @param {Number} value
     */
    public updatePlayerInfo(key:string, value: any) {
        let isChanged = false;
        if (this.playerInfo.hasOwnProperty(key)) {
            if (typeof value === 'number') {
                isChanged = true;
                this.playerInfo[key] += value;
                if (this.playerInfo[key] < 0) {
                    this.playerInfo[key] = 0;
                }
                //return;
            } else if (typeof value === 'boolean' || typeof value === 'string') {
                isChanged = true;
                this.playerInfo[key] = value;
            }
        }
        if (isChanged) {
            //有修改就保存到localcache
            StorageManager.instance.setConfigData(constant.LOCAL_CACHE.PLAYER, JSON.stringify(this.playerInfo));
        }
    }

    public clear () {
        this.playerInfo = {};
        this.settings = {};
        this.saveAll();
    }
}
