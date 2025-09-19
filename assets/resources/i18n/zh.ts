
const win = window as any;

export const languages = {
    "choose": {
        "tips": '请划动水果进行游戏哈',
    },
};

if (!win.languages) {
    win.languages = {};
}

win.languages.zh = languages;