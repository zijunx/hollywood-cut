import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clapperboard, UploadCloud, Film, Camera, Settings, Star, Play, CheckCircle2, RotateCcw, Download, Wand2, RefreshCcw } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';

// --- Gemini API Service (Inlined to avoid local MIME type issues) ---
const getBase64Data = (dataUrl) => dataUrl.split(',')[1];
const getMimeType = (dataUrl) => dataUrl.split(';')[0].split(':')[1];

const geminiService = {
    generateSetPhoto: async (apiKey, prompt, base64ImageUrl, ratio, count = 1) => {
        const ai = new GoogleGenAI({ apiKey });
        const mimeType = getMimeType(base64ImageUrl);
        const data = getBase64Data(base64ImageUrl);

        const config = { imageConfig: { imageSize: "4K" } };//, aspectRatio: ratio } };
        const contents = [{ text: prompt }, { inlineData: { data, mimeType } }];

        const promises = Array.from({ length: count }).map(() =>
            ai.models.generateContent({ model: 'gemini-2.5-flash', contents, config })
                .then(res => {
                    const part = res.candidates?.[0]?.content?.parts?.[0];
                    if (part?.inlineData) {
                        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
                    }
                    return "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&q=80&w=800";
                }).catch(err => { console.error(err); throw err; })
        );
        return Promise.all(promises);
    },

    editSetPhoto: async (apiKey, base64ImageUrl, prompt) => {
        const ai = new GoogleGenAI({ apiKey });
        const mimeType = getMimeType(base64ImageUrl);
        const data = getBase64Data(base64ImageUrl);

        const res = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: [{ text: prompt }, { inlineData: { data, mimeType } }]
        });

        const part = res.candidates?.[0]?.content?.parts?.[0];
        if (part?.inlineData) {
            return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
        return base64ImageUrl;
    },

    getMoviePosterImpression: async (apiKey, movieName) => {
        const ai = new GoogleGenAI({ apiKey });
        const res = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: [{ text: `A cinematic, iconic movie poster for the movie ${movieName}, impressionistic, abstract blur, blue and orange tones, no text` }]
        }).catch(e => null);

        if (res) {
            const part = res.candidates?.[0]?.content?.parts?.[0];
            if (part?.inlineData) {
                return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
            }
        }
        return null;
    }
};

// --- Constants ---
const PROMPT_TEMPLATE = `【人物与面容】
核心人物： 以上传图片为唯一面部参考，100%精确重构该人物的面部骨骼结构、皮肤纹理、发型及神态...
[INSERT MOVIE NAME HERE]主演： 呈现其于电影拍摄期间的样貌...
互动状态： 两人身着各自的戏服，在电影拍摄间隙...

【镜头与构图】
镜头： 专业人像摄影机模式拍摄... [INSERT DOF HERE]
构图： [INSERT RATIO HERE] 采用生活化、不拘谨的抓拍构图...

【灯光与色彩】
主光源： 完全遵循所选电影场景的环境光逻辑...
色彩风格： 电影风格的色调...

【服装与造型】
上传人物着装： 保持不变...
[INSERT MOVIE NAME HERE]主演着装： 符合剧中时代与角色...

【动作与场景】
核心动作： 电影拍摄被短暂打断...
关键元素： 画面中需明确可见电影拍摄现场的痕迹（摄影机、灯光架、麦克风杆等）...

【画面风格与细节】
细节： 模拟柯达Vision3 500T电影胶片质感，带有自然的银盐颗粒感...
画面氛围： 温暖、怀旧、充满人情味...

【最终画面感受总结】
一张超写实的照片，仿佛闯入了拍摄现场...`;

const RATIOS = [
    { label: '9:16', value: '9:16' },
    { label: '3:4', value: '3:4' },
    { label: '4:3', value: '4:3' },
    { label: '16:9', value: '16:9' }
];

const DOFS = [
    { label: 'f/1.2', value: 'f/1.2' },
    { label: 'f/4', value: 'f/4' },
    { label: 'f/11', value: 'f/11' }
];

// --- Utilities ---
const toBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
});

// --- Components ---

// Background Decor Layer
const BackgroundDecor = ({ bgImage }) => {
    return (
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden mix-blend-multiply flex justify-center items-center opacity-10">
            {bgImage ? (
                <motion.img
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 2 }}
                    src={bgImage}
                    className="w-full h-full object-cover filter blur-3xl scale-110"
                />
            ) : (
                <div className="absolute inset-0 flex space-x-20 p-10 opacity-50">
                    {/* Placeholder Jazz/Western abstract shapes */}
                    <Star className="text-primary w-24 h-24 animate-pulse" />
                    <Film className="text-secondary w-32 h-32" style={{ transform: 'rotate(15deg)' }} />
                    <Star className="text-accent w-16 h-16" style={{ transform: 'translateY(200px)' }} />
                </div>
            )}
        </div>
    );
};

// 1. Auth View
const AuthScreen = ({ onLogin }) => {
    const [key, setKey] = useState("");

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="min-h-screen flex items-center justify-center relative z-10 p-4"
        >
            <div className="bg-canvas border-4 border-primary p-12 max-w-md w-full shadow-2xl relative text-center">
                <div className="absolute -top-10 left-1/2 transform -translate-x-1/2 w-20 h-20 bg-primary rounded-full flex items-center justify-center border-4 border-canvas shadow-[0_0_15px_rgba(255,69,0,0.5)]">
                    <Clapperboard className="text-canvas w-10 h-10" />
                </div>

                <h1 className="font-cinematic text-4xl italic text-primary mt-8 mb-2">HOLLYWOOD CUT</h1>
                <p className="font-mono text-secondary text-sm mb-8 tracking-widest">JAZZ & WESTERN ED.</p>

                <input
                    type="password"
                    placeholder="Enter Gemini API Key..."
                    className="w-full border-b-2 border-primary bg-transparent py-3 text-center outline-none focus:border-accent text-primary mb-8 transition-colors font-mono placeholder-primary/40"
                    value={key}
                    onChange={(e) => setKey(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && onLogin(key)}
                />

                <button
                    onClick={() => onLogin(key)}
                    className="w-full bg-primary text-canvas font-bold py-4 hover:bg-accent transition-colors flex items-center justify-center gap-2 group"
                >
                    <Play className="w-5 h-5 group-hover:scale-110 transition-transform" />
                    <span className="tracking-widest">进入电影片场</span>
                </button>
            </div>
        </motion.div>
    );
};

// Main App Container
const MainScreen = ({ apiKey, onReset }) => {
    const [movieName, setMovieName] = useState("");
    const [ratio, setRatio] = useState(RATIOS[0].value);
    const [dof, setDof] = useState(DOFS[0].value);
    const [baseImage, setBaseImage] = useState(null);
    const [promptText, setPromptText] = useState("");
    const [count, setCount] = useState(1);

    const [bgImage, setBgImage] = useState(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [results, setResults] = useState([]);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [magicEditPrompt, setMagicEditPrompt] = useState("");
    const [isEditing, setIsEditing] = useState(false);

    // Debounce movie name logic for background
    useEffect(() => {
        if (!movieName || movieName.length < 2) return;
        const timer = setTimeout(() => {
            geminiService.getMoviePosterImpression(apiKey, movieName)
                .then(img => { if (img) setBgImage(img); });
        }, 1200);
        return () => clearTimeout(timer);
    }, [movieName, apiKey]);

    const handleUpload = async (e) => {
        const file = e.target.files?.[0];
        if (file) {
            const b64 = await toBase64(file);
            setBaseImage(b64);
        }
    };

    const generatePrompt = () => {
        let text = PROMPT_TEMPLATE;
        text = text.replace(/\[INSERT MOVIE NAME HERE\]/g, movieName || "未知");
        text = text.replace(/\[INSERT DOF HERE\]/g, dof);
        text = text.replace(/\[INSERT RATIO HERE\]/g, ratio);
        setPromptText(text);
    };

    const handleAction = async () => {
        if (!baseImage) return alert("请先上传参考图");
        if (!promptText) generatePrompt();

        setIsGenerating(true);
        setResults([]);
        try {
            const currentPrompt = promptText || PROMPT_TEMPLATE; // Ensure there's a prompt
            const generatedImages = await geminiService.generateSetPhoto(
                apiKey,
                currentPrompt,
                baseImage,
                ratio,
                count
            );
            setResults(generatedImages.filter(Boolean));
            setSelectedIndex(0);
        } catch (error) {
            alert("Generation failed: " + error.message);
        } finally {
            setIsGenerating(false);
        }
    };

    const handleMagicEdit = async () => {
        if (!results[selectedIndex] || !magicEditPrompt) return;
        setIsEditing(true);
        try {
            const editedImage = await geminiService.editSetPhoto(apiKey, results[selectedIndex], magicEditPrompt);
            const newRes = [...results];
            newRes[selectedIndex] = editedImage;
            setResults(newRes);
            setMagicEditPrompt("");
        } catch (e) {
            alert("Edit failed: " + e.message);
        } finally {
            setIsEditing(false);
        }
    };

    return (
        <div className="relative z-10 flex flex-col flex-1 pb-16">
            {/* Header */}
            <header className="p-6 flex justify-between items-end border-b-2 border-primary/20 bg-canvas/80 backdrop-blur">
                <h1 className="font-cinematic text-5xl italic text-primary">
                    Hollywood <span className="text-accent">Cut</span>
                </h1>
                <button onClick={onReset} className="font-mono text-xs text-secondary hover:text-accent flex items-center gap-1">
                    <RotateCcw className="w-3 h-3" /> RESET API KEY
                </button>
            </header>

            <main className="flex-1 grid grid-cols-1 lg:grid-cols-2 p-6 gap-8">
                {/* Left Controls */}
                <div className="flex flex-col gap-6">
                    {/* Uploader */}
                    <div className={`border-2 border-dashed p-8 flex flex-col items-center justify-center text-center cursor-pointer relative transition-colors ${baseImage ? 'border-primary' : 'border-primary/40 hover:border-accent hover:bg-accent/5'}`}
                        onClick={() => document.getElementById('uploader').click()}>
                        <input id="uploader" type="file" className="hidden" accept="image/*" onChange={handleUpload} />
                        {baseImage ? (
                            <img src={baseImage} className="absolute inset-0 w-full h-full object-cover opacity-60" />
                        ) : (
                            <>
                                <UploadCloud className="w-12 h-12 text-primary/40 mb-4" />
                                <p className="font-mono text-primary text-sm">UPLOAD FACE REFERENCE</p>
                            </>
                        )}
                        {baseImage && <CheckCircle2 className="absolute top-4 right-4 text-primary z-10" />}
                    </div>

                    {/* Settings */}
                    <div className="bg-white border text-primary border-primary p-6 shadow-sm">
                        <h2 className="font-mono text-sm tracking-widest mb-6 border-b border-primary/20 pb-2 flex items-center gap-2"><Settings className="w-4 h-4" /> SCENE SETTINGS</h2>

                        <div className="space-y-6">
                            <div>
                                <label className="block text-xs font-bold mb-2">MOVIE NAME / SCENE</label>
                                <input
                                    className="w-full border-b border-primary bg-transparent text-lg outline-none focus:border-accent pb-1"
                                    placeholder="e.g. Inception, The Godfather"
                                    value={movieName}
                                    onChange={(e) => setMovieName(e.target.value)}
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold mb-2">ASPECT RATIO</label>
                                <div className="flex flex-wrap gap-2">
                                    {RATIOS.map(r => (
                                        <button
                                            key={r.value}
                                            onClick={() => setRatio(r.value)}
                                            className={`px-3 py-1 text-sm border transition-colors ${ratio === r.value ? 'bg-accent text-white border-accent' : 'border-primary/30 hover:border-accent hover:text-accent'}`}
                                        >
                                            {r.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold mb-2">DEPTH OF FIELD (LENS)</label>
                                <div className="flex flex-wrap gap-2">
                                    {DOFS.map(d => (
                                        <button
                                            key={d.value}
                                            onClick={() => setDof(d.value)}
                                            className={`px-3 py-1 text-sm border font-mono transition-colors ${dof === d.value ? 'bg-primary text-white border-primary' : 'border-primary/30 hover:border-primary'}`}
                                        >
                                            {d.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Prompt */}
                    <div className="prompt-paper border border-primary p-6">
                        <div className="flex justify-between items-center mb-4 border-b border-primary/20 pb-2">
                            <h2 className="font-mono text-sm tracking-widest text-primary flex items-center gap-2"><Film className="w-4 h-4" /> DIRECTOR'S PROMPT</h2>
                            <button onClick={generatePrompt} className="text-xs bg-primary text-white px-3 py-1 hover:bg-accent transition-colors disabled:opacity-50">
                                AUTOFILL
                            </button>
                        </div>
                        <textarea
                            className="w-full h-48 resize-none outline-none font-ui text-sm text-primary/80 bg-transparent leading-relaxed"
                            placeholder="Click autofill to generate prompt template, or type here manually..."
                            value={promptText}
                            onChange={(e) => setPromptText(e.target.value)}
                        />
                    </div>

                    {/* Action */}
                    <div className="flex gap-4">
                        <select
                            className="border-2 border-primary bg-transparent text-primary font-mono outline-none px-4"
                            value={count}
                            onChange={(e) => setCount(Number(e.target.value))}
                        >
                            <option value={1}>x1 Shot</option>
                            <option value={2}>x2 Shots</option>
                        </select>
                        <button
                            onClick={handleAction}
                            disabled={isGenerating || !baseImage}
                            className={`flex-1 py-4 text-2xl font-cinematic italic text-white flex justify-center items-center gap-2 transition-colors ${isGenerating ? 'bg-primary/50' : (baseImage ? 'bg-accent hover:bg-[#E63E00]' : 'bg-primary opacity-50')}`}
                        >
                            {isGenerating ? (
                                <><RefreshCcw className="w-6 h-6 animate-spin" /> PROCESSING...</>
                            ) : (
                                <><Star className="w-6 h-6 fill-current" /> ACTION</>
                            )}
                        </button>
                    </div>
                </div>

                {/* Right Monitor */}
                <div className="flex flex-col gap-4">
                    <div className="relative border-4 border-primary p-2 flex-1 min-h-[500px] flex flex-col bg-canvas shadow-lg">
                        <div className="border border-dashed border-primary/40 flex-1 flex flex-col justify-center items-center bg-black/5 relative overflow-hidden group">
                            <AnimatePresence mode="wait">
                                {isGenerating ? (
                                    <motion.div
                                        key="generating"
                                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                        className="flex flex-col items-center"
                                    >
                                        <div className="relative w-24 h-24 flex justify-center items-center">
                                            <div className="absolute inset-0 border-4 border-t-accent border-r-transparent border-b-accent border-l-transparent rounded-full animate-spin"></div>
                                            <div className="absolute w-12 h-12 bg-primary/20 rounded-full animate-ping"></div>
                                            <Camera className="w-6 h-6 text-primary" />
                                        </div>
                                        <div className="mt-6 font-mono tracking-widest text-primary animate-pulse">DEVELOPING...</div>
                                    </motion.div>
                                ) : results.length > 0 ? (
                                    <motion.div
                                        key="result"
                                        initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                        className="absolute inset-0 w-full h-full"
                                    >
                                        <img src={results[selectedIndex]} className="w-full h-full object-contain" />
                                        <a
                                            href={results[selectedIndex]}
                                            download={`hollywood-cut-${selectedIndex}.jpg`}
                                            className="absolute bottom-4 right-4 bg-primary text-white p-3 rounded-none hover:bg-accent transition-colors opacity-0 group-hover:opacity-100 shadow-md"
                                        >
                                            <Download className="w-5 h-5" />
                                        </a>
                                    </motion.div>
                                ) : (
                                    <motion.div
                                        key="empty"
                                        initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                        className="text-center"
                                    >
                                        <div className="font-western text-6xl text-primary/20 mb-2">NO SIGNAL</div>
                                        <div className="font-mono tracking-widest text-primary/40 text-sm">STANDBY FOR ACTION</div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>

                    {/* Gallery if multiple */}
                    {results.length > 1 && (
                        <div className="flex gap-2 overflow-x-auto py-2">
                            {results.map((r, i) => (
                                <div
                                    key={i}
                                    onClick={() => setSelectedIndex(i)}
                                    className={`h-24 w-24 flex-shrink-0 cursor-pointer border-2 transition-all relative ${i === selectedIndex ? 'border-accent' : 'border-primary/20 hover:border-primary'}`}
                                >
                                    <img src={r} className="w-full h-full object-cover" />
                                    {i === selectedIndex && <div className="absolute top-1 right-1 bg-accent rounded-full p-0.5"><CheckCircle2 className="w-3 h-3 text-white" /></div>}
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Magic Edit */}
                    {results.length > 0 && !isGenerating && (
                        <div className="bg-primary text-white p-4 flex gap-4 mt-auto">
                            <div className="flex-1 flex bg-white/10 items-center p-2 border border-white/20">
                                <Wand2 className="w-4 h-4 ml-2 mr-3 opacity-70" />
                                <input
                                    className="bg-transparent outline-none flex-1 text-sm font-mono placeholder-white/40"
                                    placeholder="Magic Edit (e.g. 'make it black and white')"
                                    value={magicEditPrompt}
                                    onChange={e => setMagicEditPrompt(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && handleMagicEdit()}
                                    disabled={isEditing}
                                />
                            </div>
                            <button
                                onClick={handleMagicEdit}
                                disabled={isEditing || !magicEditPrompt}
                                className="bg-accent px-6 py-2 font-cinematic italic font-bold hover:bg-white hover:text-accent transition-colors disabled:opacity-50 flex items-center gap-2"
                            >
                                {isEditing ? <RefreshCcw className="w-4 h-4 animate-spin" /> : 'APPLY CUT'}
                            </button>
                        </div>
                    )}
                </div>
            </main>

            {/* Footer */}
            <footer className="fixed bottom-0 left-0 right-0 bg-primary text-canvas text-xs font-mono py-2 px-6 flex justify-between tracking-widest z-20">
                <span>HOLLYWOOD CUT ★ JAZZ & WESTERN EDITION</span>
                <span>VOL. 2.0 // GEMINI POWERED</span>
            </footer>
        </div>
    );
};

const App = () => {
    const [apiKey, setApiKey] = useState(() => import.meta.env.VITE_GEMINI_API_KEY || localStorage.getItem("gemini_api_key") || "");
    const [bgImage, setBgImage] = useState(null);

    const handleLogin = (key) => {
        if (!key) return;
        setApiKey(key);
        localStorage.setItem("gemini_api_key", key);
    };

    const handleReset = () => {
        setApiKey("");
        localStorage.removeItem("gemini_api_key");
    };

    return (
        <React.Fragment>
            <BackgroundDecor bgImage={bgImage} />
            {apiKey ? (
                <MainScreen apiKey={apiKey} onReset={handleReset} />
            ) : (
                <AuthScreen onLogin={handleLogin} />
            )}
        </React.Fragment>
    );
};

export default App;
