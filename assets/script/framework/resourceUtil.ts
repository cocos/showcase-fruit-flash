import { _decorator, Prefab, Node, SpriteComponent, SpriteFrame, resources, error, instantiate, isValid, find, TextAsset } from "cc";
const { ccclass } = _decorator;
//资源加载脚本
@ccclass("resourceUtil")
export class resourceUtil {
    /**
 * 加载资源
 * @param url   资源路径
 * @param type  资源类型
 * @param cb    回调
 * @method loadRes
 */
    public static loadRes(url: string, type: any, cb: Function) {
        resources.load(url, (err: any, res: any) => {
            if (err) {
                error(err.message || err);
                cb(err, res);
                return;
            }

            cb(null, res);
        })
    }

    /**
   * 获取多模型数据
   * @param path 资源路径
   * @param arrName 资源名称
   * @param progressCb 过程回调函数
   * @param completeCb 完成回调函数
   */
    public static loadEffectRes(modulePath: string) {
        return new Promise((resolve, reject) => {
            this.loadRes(`prefab/effect/${modulePath}`, Prefab, (err: any, prefab: Prefab) => {
                if (!err) {
                    resolve && resolve(prefab);
                }
            })
        })
    }

    /**
    * 获取贴图资源
    * @param path 贴图路径
    * @returns 
    */
    public static loadModelRes(modulePath: string) {
        return new Promise((resolve, reject) => {
            this.loadRes(`prefab/model/${modulePath}`, Prefab, (err: any, prefab: Prefab) => {
                if (!err) {
                    resolve && resolve(prefab);
                }
            })
        })
    }

    /**
     * 获取关卡数据
     * @param level 关卡
     * @param cb 回调函数
     */
    public static getMap(level: number, cb: Function) {
        let levelStr: string = 'map';
        //前面补0
        if (level >= 100) {
            levelStr += level;
        } else if (level >= 10) {
            levelStr += '0' + level;
        } else {
            levelStr += '00' + level;
        }

        this.loadRes(`map/config/${levelStr}`, null, (err: {}, txtAsset: any) => {
            if (err) {
                cb(err, txtAsset);
                return;
            }

            let content: string = '';
            if (txtAsset._file) {
                //@ts-ignore
                if (window['LZString']) {
                    //@ts-ignore
                    content = window['LZString'].decompressFromEncodedURIComponent(txtAsset._file);
                }
                let objJson = JSON.parse(content);
                cb(null, objJson);
            } else if (txtAsset.text) {
                //@ts-ignore
                if (window['LZString']) {
                    //@ts-ignore
                    content = window['LZString'].decompressFromEncodedURIComponent(txtAsset.text);
                }
                let objJson = JSON.parse(content);
                cb(null, objJson);
            } else if (txtAsset.json) {
                cb(null, txtAsset.json);
            } else {
                cb('failed');
            }
        });
    }

    /**
     * 获取关卡数据
     * @param type 关卡类型
     * @param arrName 资源名称
     * @param progressCb 过程回调函数
     * @param completeCb 完成回调函数
     */
    public static getMapObj(type: string, arrName: Array<string>, progressCb?: any, completeCb?: any) {
        let arrUrls: string[] = [];
        for (let idx = 0; idx < arrName.length; idx++) {
            arrUrls.push(`map/${type}/${arrName[idx]}`)
        }

        resources.load(arrUrls, Prefab, progressCb, completeCb);
    }

    /**
    * 获取UI prefab
    * @param prefabPath prefab路径 
    * @param cb 回调函数
    */
    public static getUIPrefabRes(prefabPath: string, cb: Function = ()=>{}) {
        this.loadRes("prefab/ui/" + prefabPath, Prefab, cb);
    }

    /**
     * 创建ui界面
     * @param path ui路径
     * @param cb 回调函数
     * @param parent 父节点
     */
    public static createUI(path: string, cb?: Function, parent?: Node) {
        this.getUIPrefabRes(path, function (err: {}, prefab: Prefab) {
            if (err) return;
            let node: Node = instantiate(prefab);
            node.setPosition(0, 0, 0);
            if (!parent) {
                parent = find("Canvas") as Node;
            }

            parent.addChild(node);
            cb && cb(null, node);
        });
    }

    /**
     * 获取文本数据
     * @param fileName 文件名
     * @param cb  回调函数
     */
    public static getTextData(fileName: string, cb: Function) {
        this.loadRes("datas/" + fileName, null, function (err: any, content: TextAsset) {
            if (err) {
                error(err.message || err);
                return;
            }

            let text: string = content.text;
            cb(err, text);
        });
    }

    public static setSpriteFrame(path: string, sprite: SpriteComponent, cb: Function) {
        this.loadRes(path + '/spriteFrame', SpriteFrame, function (err: any, sf: SpriteFrame) {
            if (err) {
                console.error('set sprite frame failed! err:', path, err);
                cb(err);
                return;
            }

            if (sprite && isValid(sprite)) {
                sprite.spriteFrame = sf;
                cb(null);
            }
        });
    }

    public static getEffect(name: string, cb: Function) {
        this.loadRes(`prefab/effect/${name}`, Prefab, cb);
    }

    public static getFruit(name: string, cb: Function) {
        let path = `prefab/fruit/${name}`
        this.loadRes(path, Prefab, cb);
    }
}
