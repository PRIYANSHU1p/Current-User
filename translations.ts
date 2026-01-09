
import { Language } from './types';

export const translations = {
  en: {
    sidebar: {
      dashboard: "Mission Control",
      missionHub: "Strategic Orbit",
      journal: "Logbook",
      aether: "Aether Dock",
      endSession: "End Session",
      dialect: "Neural Dialect",
      secure: "Secure: Active",
      core: "Core: 4.0.0-PRO"
    },
    dashboard: {
      title: "Command Center",
      status: "Status: Optimal",
      integrity: "Mission Integrity",
      velocity: "Orbital Velocity",
      briefing: "Briefing",
      openNodes: "Open Protocol",
      closedNodes: "Closed Nodes",
      activeFeed: "Active Feed",
      logBrief: "Log Brief",
      empty: "Empty"
    },
    missionHub: {
      title: "Mission Hub",
      mapping: "Strategic Orbital Mapping",
      parser: "Astro-Parser",
      protocol: "Active Protocol",
      nodes: "Nodes",
      initNode: "Initialize Node",
      setAlert: "Signal Config",
      defaultSignal: "Synthesized Space Alert",
      customSignal: "Custom Uplink",
      testSignal: "Test Signal",
      saveSignal: "Archive Signal"
    },
    journal: {
      title: "Celestial Log",
      mapping: "Observations & Reflections Core",
      starDate: "Global Synced Time",
      placeholderTitle: "ENTER MISSION LOG TITLE...",
      placeholderContent: "Begin transmission of celestial observations...",
      archive: "Archive Transmission",
      archives: "Archives",
      noLogs: "No Logs Recovered"
    },
    aether: {
      title: "Aether Dock",
      mapping: "Atmospheric Interface v4.0",
      uplink: "Uplink Archive",
      coreStarfield: "Core Starfield",
      neutralPattern: "Neutral Engine Pattern"
    },
    chat: {
      welcome: "Greetings, Commander. Nova Core is synchronized and awaiting your command. I can now 'Imagine' new visual themes for our bridge.",
      generating: "Initiating Visual Synthesis...",
      success: "Atmospheric reconfiguration complete. New archive added to Aether Dock.",
      error: "Neural link failed. Visual synthesis aborted.",
      placeholder: "Transmit neural command or 'Imagine a nebula'...",
      listening: "LISTENING FOR NEURAL STREAM...",
      micError: "Neural link could not be established."
    },
    vault: {
      title: "Security Protocol",
      awaiting: "Awaiting Commander Verification",
      bioActive: "Protocol: Bio-Active 9.4",
      accessKey: "ENTER ACCESS KEY",
      initiate: "Initiate Link Sequence"
    }
  },
  hi: {
    sidebar: {
      dashboard: "मिशन कंट्रोल",
      missionHub: "रणनीतिक कक्षा",
      journal: "लॉगबुक",
      aether: "ईथर डॉक",
      endSession: "सत्र समाप्त करें",
      dialect: "न्यूरल बोली",
      secure: "सुरक्षित: सक्रिय",
      core: "कोर: 4.0.0-PRO"
    },
    dashboard: {
      title: "कमांड सेंटर",
      status: "स्थिति: अनुकूल",
      integrity: "मिशन अखंडता",
      velocity: "कक्षीय वेग",
      briefing: "ब्रीफिंग",
      openNodes: "खुला प्रोटोकॉल",
      closedNodes: "बंद नोड्स",
      activeFeed: "सक्रिय फीड",
      logBrief: "लॉग संक्षिप्त",
      empty: "खाली"
    },
    missionHub: {
      title: "मिशन हब",
      mapping: "रणनीतिक कक्षीय मानचित्रण",
      parser: "एस्ट्रो-पार्सर",
      protocol: "सक्रिय प्रोटोकॉल",
      nodes: "नोड्स",
      initNode: "नोड शुरू करें",
      setAlert: "सिग्नल कॉन्फ़िगरेशन",
      defaultSignal: "सिंथेसाइज्ड स्पेस अलर्ट",
      customSignal: "कस्टम अपलिंक",
      testSignal: "परीक्षण सिग्नल",
      saveSignal: "सिग्नल सहेजें"
    },
    journal: {
      title: "दिव्य लॉग",
      mapping: "अवलोकन और प्रतिबिंब कोर",
      starDate: "वैश्विक समय",
      placeholderTitle: "मिशन लॉग शीर्षक दर्ज करें...",
      placeholderContent: "दिव्य अवलोकनों का प्रसारण शुरू करें...",
      archive: "ट्रांसमिशन आर्काइव करें",
      archives: "संग्रह",
      noLogs: "कोई लॉग नहीं मिला"
    },
    aether: {
      title: "ईथर डॉक",
      mapping: "वायुमंडलीय इंटरफ़ेस v4.0",
      uplink: "संग्रह अपलिंक करें",
      coreStarfield: "कोर स्टारफील्ड",
      neutralPattern: "तटस्थ इंजन पैटर्न"
    },
    chat: {
      welcome: "प्रणाम, कमांडर। नोवा कोर सक्रिय है। मैं अब हमारे ब्रिज के लिए नए दृश्यों की 'कल्पना' कर सकता हूँ।",
      generating: "दृश्य संश्लेषण शुरू हो रहा है...",
      success: "वायुमंडलीय विन्यास पूरा हुआ। ईथर डॉक में नया संग्रह जोड़ा गया।",
      error: "न्यूरल लिंक विफल। दृश्य संश्लेषण बीच में ही रुक गया।",
      placeholder: "आदेश भेजें या कहें 'एक आकाशगंगा की कल्पना करो'...",
      listening: "न्यूरल स्ट्रीम सुनी जा रही है...",
      micError: "न्यूरल लिंक स्थापित नहीं किया जा सका।"
    },
    vault: {
      title: "सुरक्षा प्रोटोकॉल",
      awaiting: "कमांडर सत्यापन की प्रतीक्षा",
      bioActive: "प्रोटोकॉल: बायो-एक्टिव 9.4",
      accessKey: "एक्सेस कुंजी दर्ज करें",
      initiate: "लिंक अनुक्रम शुरू करें"
    }
  },
  hinglish: {
    sidebar: {
      dashboard: "Mission Control",
      missionHub: "Strategy Orbit",
      journal: "Diary/Logs",
      aether: "Visual Dock",
      endSession: "Logout Karein",
      dialect: "Neural Dialect",
      secure: "Security: On",
      core: "Nova Core v4"
    },
    dashboard: {
      title: "Command Center",
      status: "Status: All Set",
      integrity: "Mission Progress",
      velocity: "Orbit Speed",
      briefing: "Briefing Report",
      openNodes: "Current Tasks",
      closedNodes: "Done Tasks",
      activeFeed: "Live Feed",
      logBrief: "Last Journal",
      empty: "Khaali Hai"
    },
    missionHub: {
      title: "Mission Hub",
      mapping: "Orbit Mapping",
      parser: "AI Parser",
      protocol: "Active Tasks",
      nodes: "Items",
      initNode: "Naya Task Add Karein",
      setAlert: "Alert Signal",
      defaultSignal: "Default Space Sound",
      customSignal: "Apna Audio Daalein",
      testSignal: "Check Karein",
      saveSignal: "Signal Save Karein"
    },
    journal: {
      title: "Space Logbook",
      mapping: "Thoughts & Notes",
      starDate: "Current Time",
      placeholderTitle: "Log ka title likhein...",
      placeholderContent: "Apne thoughts yahan share karein...",
      archive: "Save Karein",
      archives: "Old Logs",
      noLogs: "Koi logs nahi mile"
    },
    aether: {
      title: "Visual Dock",
      mapping: "Background Control",
      uplink: "File Upload Karein",
      coreStarfield: "Default Starfield",
      neutralPattern: "Standard Look"
    },
    chat: {
      welcome: "Hello Commander! Nova Core online hai. Ab main hamare bridge ke liye naye themes 'Imagine' kar sakta hoon.",
      generating: "Visual bana raha hoon...",
      success: "Background ready hai! Naya wallpaper Aether Dock mein add kar diya gaya hai.",
      error: "Error aa gaya. Visual synthesis nahi ho paya.",
      placeholder: "Command do ya 'Imagine a sci-fi city' likho...",
      listening: "Sun raha hoon, Command dein...",
      micError: "Mic connect nahi ho pa raha."
    },
    vault: {
      title: "Secure Login",
      awaiting: "Commander, ID verify karein",
      bioActive: "Bio-Scan Active",
      accessKey: "PASSWORD DAALEIN",
      initiate: "Login Sequence Start"
    }
  }
};
