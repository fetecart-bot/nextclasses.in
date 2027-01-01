import {HINDI_MOBILE_SIGNUP} from '../data/hindiMobileSignup';
import { HINDI_ENROLLMENT_UI } from '../data/hindiEnrollment';
import { HINDI_CATALOGUE } from '../data/hindiCatalogue';

export const HINDI_CURRENT_EXTRAS: Record<string,string> = {
 'Andhra Pradesh':'आंध्र प्रदेश','Arunachal Pradesh':'अरुणाचल प्रदेश','Assam':'असम','Bihar':'बिहार','Chhattisgarh':'छत्तीसगढ़','Goa':'गोवा','Gujarat':'गुजरात','Haryana':'हरियाणा','Himachal Pradesh':'हिमाचल प्रदेश','Jharkhand':'झारखंड','Karnataka':'कर्नाटक','Kerala':'केरल','Madhya Pradesh':'मध्य प्रदेश','Maharashtra':'महाराष्ट्र','Manipur':'मणिपुर','Meghalaya':'मेघालय','Mizoram':'मिजोरम','Nagaland':'नागालैंड','Odisha':'ओडिशा','Punjab':'पंजाब','Rajasthan':'राजस्थान','Sikkim':'सिक्किम','Tamil Nadu':'तमिलनाडु','Telangana':'तेलंगाना','Tripura':'त्रिपुरा','Uttar Pradesh':'उत्तर प्रदेश','Uttarakhand':'उत्तराखंड','West Bengal':'पश्चिम बंगाल','Andaman and Nicobar Islands':'अंडमान और निकोबार द्वीपसमूह','Chandigarh':'चंडीगढ़','Dadra and Nagar Haveli and Daman and Diu':'दादरा और नगर हवेली और दमन और दीव','Delhi':'दिल्ली','Jammu and Kashmir':'जम्मू और कश्मीर','Ladakh':'लद्दाख','Lakshadweep':'लक्षद्वीप','Puducherry':'पुदुचेरी',
 'Maths Foundations':'गणित की बुनियाद','CBSE Classes 5–8':'CBSE कक्षा 5–8','Included in the existing tuition plan':'मौजूदा स्कूल ट्यूशन योजना में शामिल','Division, fractions and decimals':'भाग, भिन्न और दशमलव','Percentages and everyday word problems':'प्रतिशत और रोजमर्रा के सवाल','Basic algebra and progress checks':'बीजगणित की बुनियाद और अभ्यास की जाँच',
 'CBSE Board Revision':'CBSE बोर्ड परीक्षा का दोहराव','Classes 10 & 12':'कक्षा 10 और 12','Chapter revision and concept checks':'अध्याय का दोहराव और समझ की जाँच','Sample-paper practice with explained answers':'समझाए गए उत्तरों के साथ नमूना प्रश्नपत्र का अभ्यास','Answer structure, timing and correction':'उत्तर लिखने का तरीका, समय और सुधार',
 'AI & Computational Thinking':'AI और कदम-दर-कदम सोच','Classes 5–8 · parent-managed learning':'कक्षा 5–8 · माता-पिता की देखरेख में पढ़ाई','Introductory activities in tuition · enquire about the extended track':'ट्यूशन में शुरुआती गतिविधियाँ · आगे की पढ़ाई के बारे में पूछें','Patterns, puzzles and step-by-step algorithms':'पैटर्न, पहेलियाँ और क्रम से हल करने के तरीके','What AI can and cannot do':'AI क्या कर सकता है और क्या नहीं','Digital safety and responsible use':'डिजिटल सुरक्षा और जिम्मेदारी से उपयोग',
 'Spoken English & Confidence for Students':'विद्यार्थियों के लिए बोलचाल की अंग्रेज़ी और आत्मविश्वास','School learners · parent-managed access':'स्कूली विद्यार्थी · माता-पिता की देखरेख में उपयोग','A focused pathway in our English speaking course':'हमारे अंग्रेज़ी बोलने के कोर्स में सीखने का एक रास्ता','Self-introductions and classroom conversations':'अपना परिचय और कक्षा में बातचीत','Storytelling and short presentations':'कहानी सुनाना और छोटे प्रस्तुतिकरण','Clear speech and constructive self-review':'साफ बोलना और अपनी गलतियाँ सुधारना',
 'Practical ChatGPT for Teachers':'शिक्षकों के लिए उपयोगी ChatGPT','Teachers and adult educators':'शिक्षक और वयस्क प्रशिक्षक','A focused pathway in our existing ChatGPT course':'हमारे मौजूदा ChatGPT कोर्स में सीखने का एक रास्ता','Lesson plans and differentiated explanations':'पाठ की योजना और अलग जरूरतों के अनुसार समझाना','Worksheets, quizzes and answer rubrics':'वर्कशीट, क्विज़ और उत्तर जाँचने के मानदंड','Fact-checking and protecting student information':'तथ्यों की जाँच और विद्यार्थियों की जानकारी की सुरक्षा',
 'Back to sign in':'साइन इन पर वापस जाएँ','Website language':'वेबसाइट की भाषा','Page language':'वेबसाइट की भाषा','Show password':'पासवर्ड दिखाएँ','Hide password':'पासवर्ड छिपाएँ',
 'Class':'कक्षा','School Tuition':'स्कूल ट्यूशन','Entrance Preparation':'प्रवेश परीक्षा की तैयारी','Yoga in English':'अंग्रेज़ी में योग','ChatGPT & Languages':'ChatGPT और भाषाएँ',
 'NextClasses parent account':'NextClasses पर माता-पिता का खाता','Lifetime school tuition':'आजीवन स्कूल ट्यूशन','Account created':'खाता बन गया','Payment confirmed':'भुगतान की पुष्टि हो गई',
 'New parent? Create your NextClasses account':'नया NextClasses खाता बनाएँ',
 'Parent or guardian email':'माता-पिता या अभिभावक का ईमेल',
 'Create a NextClasses parent account — Class':'NextClasses पर खाता बनाएँ — कक्षा',
 'Create my parent account':'मेरा खाता बनाएँ',
 'Send verification code':'ईमेल पर कोड भेजें',
 'Six-digit email code':'ईमेल से मिला 6 अंकों का कोड',
 'Choose a NextClasses password (12–128 characters)':'NextClasses के लिए नया पासवर्ड (12–128 अक्षर)',
 'Continue to ₹100 lifetime activation':'अब ₹100 देकर आजीवन स्कूल ट्यूशन लें',
 'Existing account? Activate lifetime tuition — ₹100':'पहले से खाता है? ₹100 वाली योजना शुरू करें',
 "Student's class":'बच्चे की कक्षा','School syllabus':'स्कूल का बोर्ड',
 'State syllabus — NCERT-based support':'राज्य बोर्ड — NCERT के आधार पर मदद',
 'I am 18 or older and am the parent or guardian managing this account.':'मेरी उम्र 18 साल या उससे अधिक है। मैं बच्चे के माता-पिता या अभिभावक के रूप में यह खाता संभाल रहा/रही हूँ।',
 'NextClasses parent account email':'NextClasses खाते वाला ईमेल',
 'NextClasses account password':'NextClasses का पासवर्ड',
 'Open student portal':'पढ़ाई का पोर्टल खोलें',
 'Open student sign in':'पढ़ाई के लिए साइन इन करें',
 'Pay ₹{amount} once for lifetime tuition':'आजीवन स्कूल ट्यूशन के लिए ₹{amount} एक बार दें',
 'Already have a code? Enter it':'कोड पहले से मिला है? यहाँ भरें',
 'Already registered? Sign in':'पहले से खाता है? साइन इन करें',
 'Use the code from your newest email. It expires after 10 minutes.':'सबसे नए ईमेल का कोड भरें। वह 10 मिनट के बाद काम नहीं करेगा।',
 'Your code email was sent. Use the newest email within 10 minutes. Check Spam and Promotions if it is not in your inbox. Wait at least a minute before requesting another code.':'कोड वाला ईमेल भेज दिया गया है। सबसे नए ईमेल का कोड 10 मिनट के भीतर भरें। इनबॉक्स में नहीं दिखे तो Spam और Promotions देखें। नया कोड माँगने से पहले कम से कम एक मिनट रुकें।',
 'A new code was not sent. If you requested one recently, use the newest email or wait before retrying. Check Spam and Promotions. Existing accounts should sign in or reset their password.':'नया कोड नहीं भेजा गया है। अभी कोड माँगा था तो सबसे नया ईमेल देखें या कुछ देर बाद फिर कोशिश करें। Spam और Promotions भी देखें। पहले से खाता है तो साइन इन करें या पासवर्ड बदलने का विकल्प चुनें।',
};

/** Localizes known UI messages only; never sends account data to a translator. */
export function hindiMessage(key:string):string|undefined {
 const exact=HINDI_MOBILE_SIGNUP[key] || HINDI_CURRENT_EXTRAS[key] || HINDI_ENROLLMENT_UI[key] || HINDI_CATALOGUE[key];
 if(exact)return exact;
 const apply=(template:string,values:Record<string,string>)=>Object.entries(values).reduce((s,[k,v])=>s.replaceAll(`{${k}}`,v),HINDI_CURRENT_EXTRAS[template] || HINDI_ENROLLMENT_UI[template] || template);
 let m=key.match(/^NCERT-based Class (\d+) Tuition — All Offered Subjects$/);
 if(m)return `कक्षा ${m[1]} ट्यूशन — सभी उपलब्ध विषय (NCERT पर आधारित)`;
 m=key.match(/^Class (\d+)$/);
 if(m)return apply('Class {grade}',{grade:m[1]});
 m=key.match(/^Pay ₹(\d+) once for lifetime tuition$/);
 if(m)return apply('Pay ₹{amount} once for lifetime tuition',{amount:m[1]});
 m=key.match(/^Your trial is ready until (.+)\. Sign in with your email and the password you chose\.$/);
 if(m)return apply('Your trial is ready until {date}. Sign in with your email and the password you chose.',{date:m[1]});
 m=key.match(/^Lifetime access active · Class (\d+)$/);
 if(m)return apply('Lifetime access active · Class {grade}',{grade:m[1]});
 m=key.match(/^(Show|Hide) (.+)$/);
 if(m && /password/i.test(m[2]))return m[1]==='Show'?'पासवर्ड दिखाएँ':'पासवर्ड छिपाएँ';
 return undefined;
}
