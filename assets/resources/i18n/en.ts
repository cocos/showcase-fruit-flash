
const win = window as any;

export const languages = {
    "choose": {
        "tips": 'Wave your palm to play',
    },
};

if (!win.languages) {
    win.languages = {};
}

win.languages.en = languages;