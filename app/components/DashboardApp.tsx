"use client";

import AdminDailyJewelleryQuiz from "./AdminDailyJewelleryQuiz";
import RecruitmentDashboard from "./RecruitmentDashboard";
import recruitmentStyles from "./Recruitment.module.css";
import DailyJewelleryQuiz from "./DailyJewelleryQuiz";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { isHalfDay, leaveDayTypeLabel } from "@/lib/leaveDayType";
import NotificationDelivery from "./NotificationDelivery";
import LeaveWorkflowDetails from "./LeaveWorkflowDetails";
import LeaveReminderHistory, { type ReminderSummary } from "./LeaveReminderHistory";
import PushNotificationSetup from "./PushNotificationSetup";
import SchemeIncentives from "./SchemeIncentives";
import { employeeNotificationTarget } from "@/lib/notificationTargets";
import AdminIncentiveReports from "./AdminIncentiveReports";
import EmployeeWelcome from "./EmployeeWelcome";
import FourDotsLoader from "./FourDotsLoader";
import DashboardIcon, { navigationIcon } from "./DashboardIcon";
import GlobalDataLoader from "./GlobalDataLoader";
import { beginDataLoad } from "@/lib/dataLoading";
import { watchOfflineStatus } from "@/lib/connectivity";
import MonthlyAttendanceCalendar from "./MonthlyAttendanceCalendar";
import EmployeeReportViewer from "./EmployeeReportViewer";
import BranchAvailability from "./BranchAvailability";
import AssetHandover from "./AssetHandover";
import hrHeader from "./HrHeaderActions.module.css";
import { attendanceCalendarMonths, canViewAttendanceCalendar } from "@/lib/attendanceCalendarAccess";
import { isProfileMonthSinceJoining, profileMonthKey } from "@/lib/profileMonthVisibility";
import profileMonths from "./ProfileMonthTables.module.css";

type User = {
  id: string;
  employeeCode?: string;
  name: string;
  mobile: string;
  role: "ADMIN" | "HR" | "EMPLOYEE";
  designation?: string;
  department?: string;
  branch?: "MT" | "JB" | "VN";
  floor?: string;
  isFloorManager?: boolean;
managerScope?: "FLOOR" | "BRANCH" | "DEPARTMENT";
  dob?: string;
  doj?: string;
  exitDate?: string;
  status?: "ACTIVE" | "INACTIVE";
  photoUrl?: string;
  createdAt?: string;
  updatedAt?: string;
  lastSeenAt?: string;
  reportingRequired?: boolean;
  mustChangePassword?: boolean;
};

type LeaveInfo = {
  records: { id: string; monthYear: string; leave: number; reason?: string }[];
  balance: { financialYear: string; earned: number; used: number; currentBalance: number; rows: { monthYear: string; earned: number; used: number; balance: number }[]; negativeBalanceWarning?: boolean; excessUsed?: number };
  yearwise: Record<string, number>;
  branchHistory?: { id: string; fromBranch?: string | null; toBranch: string; changedByName?: string | null; transferredAt: string }[];
};

type Section =
  | "dashboard"
  | "employees"
  | "add"
  | "leaves"
  | "leaveRequests"
  | "officialDuty"
  | "helpTickets"
  | "reporting"
| "floorTeam"
  | "reminder"
  | "notifications"
  | "chat"
  | "reset"
  | "audit"
  | "loginHistory"
  | "export"
  | "reports"
  | "permissions"
  | "recycle"
  | "systemHealth"
  | "profile"
  | "schemes"
  | "incentiveReports"
  | "dailyQuiz"
  | "recruitment"
  | "assetHandover"
  | "changePassword";


const HINDI_UI_REPLACEMENTS: Array<[RegExp, string]> = [
  // Complete phrases first. This keeps Hindi mode natural instead of producing mixed labels.
  [/\bYour temporary password must be changed before you can continue\./g, "आगे बढ़ने से पहले आपको अपना अस्थायी पासवर्ड बदलना होगा।"],
  [/\bUse your current password and choose a new permanent password\./g, "अपना वर्तमान पासवर्ड दर्ज करें और नया स्थायी पासवर्ड चुनें।"],
  [/\bCurrent password is required\./g, "वर्तमान पासवर्ड दर्ज करना आवश्यक है।"],
  [/\bNew password must be at least 8 characters\./g, "नया पासवर्ड ठीक 6 अक्षरों का होना चाहिए।"],
  [/\b1234 cannot be used as your permanent password\./g, "1234 को स्थायी पासवर्ड के रूप में उपयोग नहीं किया जा सकता।"],
  [/\bNew password and confirm password do not match\./g, "नया पासवर्ड और पुष्टि वाला पासवर्ड मेल नहीं खाते।"],
  [/\bPassword changed successfully\./g, "पासवर्ड सफलतापूर्वक बदल दिया गया।"],
  [/\bUnable to change password\./g, "पासवर्ड बदलने में समस्या हुई।"],
  [/\bCurrent Password\b/g, "वर्तमान पासवर्ड"],
  [/\bConfirm New Password\b/g, "नए पासवर्ड की पुष्टि करें"],
  [/\bNew Password\b/g, "नया पासवर्ड"],
  [/\bShow passwords\b/g, "पासवर्ड दिखाएँ"],
  [/\bExactly 6 characters\b/g, "ठीक 6 अक्षर"],
  [/\bEnter new password\b/g, "नया पासवर्ड दर्ज करें"],
  [/\bChange Password\b/g, "पासवर्ड बदलें"],
  [/\bReset Password\b/g, "पासवर्ड रीसेट करें"],
  [/\bUpdating password\.\.\./g, "पासवर्ड बदला जा रहा है..."],
  [/\bUpdating\.\.\./g, "अपडेट किया जा रहा है..."],

  [/\bMotisons Employee System\b/g, "मोतिसन्स कर्मचारी सिस्टम"],
  [/\bEmployee System\b/g, "कर्मचारी सिस्टम"],
  [/\bUsername \/ Mobile\b/g, "यूज़रनेम / मोबाइल"],
  [/\bLogin \/ Export\b/g, "लॉगिन / एक्सपोर्ट"],
  [/\bExport Data\b/g, "डेटा एक्सपोर्ट"],
  [/\bLeave Reports\b/g, "अवकाश रिपोर्ट"],
  [/\bReporting Management\b/g, "रिपोर्टिंग प्रबंधन"],
  [/Review and approve\/reject leave requests from your team\./g, "अपनी टीम के अवकाश अनुरोध देखें और स्वीकृत या अस्वीकृत करें।"],
  [/\bEmployee Leave Requests\b/g, "कर्मचारी अवकाश अनुरोध"],
  [/\bMy Leave Requests\b/g, "मेरे अवकाश अनुरोध"],
  [/\bTotal Team Requests\b/g, "टीम के कुल अनुरोध"],
  [/\bPending Manager Action\b/g, "मैनेजर की कार्रवाई लंबित"],
  [/\bShow All Employee Requests\b/g, "सभी कर्मचारी अनुरोध दिखाएँ"],
  [/\bAll Leave Requests\b/g, "सभी अवकाश अनुरोध"],
  [/\bNot Required\b/g, "आवश्यक नहीं"],
  [/\bLeave Requests\b/g, "अवकाश अनुरोध"],
  [/\bOfficial Duty\b/g, "आधिकारिक कार्य"],
  [/\bOfficial Duty Request\b/g, "आधिकारिक कार्य अनुरोध"],
  [/\bOfficial Duty Requests\b/g, "आधिकारिक कार्य अनुरोध"],
  [/\bSent By Type\b/g, "किसने भेजा"],
  [/\bManagement Name\b/g, "प्रबंधन का नाम"],
  [/\bSelect HR\b/g, "एचआर चुनें"],
  [/\bSelect Senior\b/g, "वरिष्ठ चुनें"],
  [/\bApproval Flow\b/g, "स्वीकृति प्रक्रिया"],
  [/\bSenior Approval\b/g, "वरिष्ठ स्वीकृति"],
  [/\b1-Step Approval\b/g, "1-चरण स्वीकृति"],
  [/\b2-Step Approval\b/g, "2-चरण स्वीकृति"],
  [/\bSent By\b/g, "भेजने वाले वरिष्ठ"],
  [/\bWork Purpose\b/g, "कार्य का उद्देश्य"],
  [/\bExpected Departure\b/g, "अनुमानित प्रस्थान"],
  [/\bExpected Return\b/g, "अनुमानित वापसी"],
  [/\bWork Locations\b/g, "कार्य स्थान"],
  [/\bAdd Location\b/g, "स्थान जोड़ें"],
  [/\bSubmit Official Duty Request\b/g, "आधिकारिक कार्य अनुरोध भेजें"],
  [/\bSender Approval\b/g, "वरिष्ठ की स्वीकृति"],
  [/\bHR Approval\b/g, "एचआर स्वीकृति"],
  [/\bLeft Office\b/g, "ऑफिस से निकले"],
  [/\bReached Location\b/g, "स्थान पर पहुँचे"],
  [/\bLeft Location\b/g, "स्थान से निकले"],
  [/\bReached Office\b/g, "ऑफिस पहुँचे"],
  [/\bOpen in Maps\b/g, "मैप में खोलें"],
  [/\bLeave Request\b/g, "अवकाश अनुरोध"],
  [/\bHelp Tickets\b/g, "सहायता टिकट"],
  [/\bHelp Ticket\b/g, "सहायता टिकट"],
  [/\bRaise a help request and track its status here\./g, "यहाँ सहायता अनुरोध दर्ज करें और उसकी स्थिति देखें।"],
  [/\bRaise Ticket\b/g, "टिकट दर्ज करें"],
  [/\bEnter ticket subject\b/g, "टिकट का विषय लिखें"],
  [/\bExplain your issue\b/g, "अपनी समस्या का विवरण लिखें"],
  [/\bSearch your tickets\.\.\./g, "अपने टिकट खोजें..."],
  [/\bAll Status\b/g, "सभी स्थितियाँ"],
  [/\bTicket No\.\b/g, "टिकट नं."],
  [/\bTicket No\b/g, "टिकट नं."],
  [/\bGeneral\b/g, "सामान्य"],
  [/\bPayroll\b/g, "पेरोल"],
  [/\bAttendance\b/g, "उपस्थिति"],
  [/\bIT \/ System\b/g, "आईटी / सिस्टम"],
  [/\bOther\b/g, "अन्य"],
  [/\bCategory\b/g, "श्रेणी"],
  [/\bSubject\b/g, "विषय"],
  [/\bDescription\b/g, "विवरण"],

  [/\bMy Profile\b/g, "मेरी प्रोफ़ाइल"],
  [/\bMy Details\b/g, "मेरी जानकारी"],
  [/\bMy Team\b/g, "मेरी टीम"],
  [/\bMy Reports\b/g, "मेरी रिपोर्ट"],
  [/\bSystem Health\b/g, "सिस्टम स्थिति"],
  [/\bRecycle Bin\b/g, "रीसायकल बिन"],
  [/\bAdd Employee\b/g, "कर्मचारी जोड़ें"],
  [/\bDepartment \/ Function\b/g, "विभाग / कार्य"],
  [/\bWhole Branch\b/g, "पूरी शाखा"],
  [/\bEmployee ID\b/g, "कर्मचारी आईडी"],
  [/\bWorking Period\b/g, "कार्य अवधि"],
  [/\bEmployee Notes\b/g, "कर्मचारी नोट्स"],
  [/\bWork observations and remarks\./g, "कार्य से जुड़ी टिप्पणियाँ और नोट्स।"],
  [/\bNo notes added yet\./g, "अभी कोई नोट नहीं जोड़ा गया है।"],
  [/\bBranch \/ Store Transfer History\b/g, "शाखा / स्टोर स्थानांतरण इतिहास"],
  [/\bTransfer Date\b/g, "स्थानांतरण तिथि"],
  [/\bUpdated By\b/g, "अपडेट करने वाला"],
  [/\bNot Assigned\b/g, "निर्धारित नहीं"],
  [/\bLeave Balance\b/g, "अवकाश शेष"],
  [/\bEarned Till Current Month\b/g, "वर्तमान माह तक अर्जित"],
  [/\bUsed Leaves till Last Month\b/g, "पिछले माह तक उपयोग किए गए अवकाश"],
  [/\bUsed Leaves\b/g, "उपयोग किए गए अवकाश"],
  [/\bMonthwise Leaves\b/g, "माहवार अवकाश"],
  [/\bMonth\/Year\b/g, "माह/वर्ष"],
  [/\bReason \/ Remark\b/g, "कारण / टिप्पणी"],
  [/\bPrint \/ PDF\b/g, "प्रिंट / PDF"],

  [/\bFrom Date\b/g, "आरंभ तिथि"],
  [/\bTo Date\b/g, "अंतिम तिथि"],
  [/\bFrom Day Type\b/g, "आरंभ दिन का प्रकार"],
  [/\bTo Day Type\b/g, "अंतिम दिन का प्रकार"],
  [/\bFull Day\b/g, "पूरा दिन"],
  [/\bHalf Day\b/g, "आधा दिन"],
  [/\bTotal Leave Days\b/g, "कुल अवकाश दिवस"],
  [/\bLeave Reason\b/g, "अवकाश का कारण"],
  [/\bEnter reason for leave\b/g, "अवकाश का कारण लिखें"],
  [/\bSubmit Leave Request\b/g, "अवकाश अनुरोध भेजें"],
  [/\bManager Approval\b/g, "मैनेजर की स्वीकृति"],
  [/\bHR Approval\b/g, "HR की स्वीकृति"],
  [/\bWaiting for Manager\b/g, "मैनेजर की स्वीकृति की प्रतीक्षा"],
  [/\bWaiting for HR\b/g, "HR की स्वीकृति की प्रतीक्षा"],
  [/\bEmployee Summary\b/g, "कर्मचारी सारांश"],
  [/\bEmployee-wise leave request history and totals\./g, "कर्मचारी के अनुसार अवकाश अनुरोध का इतिहास और कुल विवरण।"],
  [/\bTotal Requests\b/g, "कुल अनुरोध"],
  [/\bRequested Days\b/g, "मांगे गए दिन"],
  [/\bApproved Days\b/g, "स्वीकृत दिन"],
  [/\bView Requests\b/g, "अनुरोध देखें"],
  [/\bShow All Requests\b/g, "सभी अनुरोध दिखाएँ"],
  [/\bCurrent FY Leave\b/g, "वर्तमान वित्तीय वर्ष का अवकाश"],
  [/\bFinancial Year\b/g, "वित्तीय वर्ष"],
  [/\bCurrent Balance till Month\b/g, "वर्तमान माह तक शेष"],
  [/\bCurrent Balance\b/g, "वर्तमान शेष"],
  [/\bNo employees found\b/g, "कोई कर्मचारी नहीं मिला"],
  [/\bNo employee found\b/g, "कोई कर्मचारी नहीं मिला"],
  [/\bNo leave requests found\b/g, "कोई अवकाश अनुरोध नहीं मिला"],
  [/\bNo employee leave requests found\b/g, "किसी कर्मचारी का अवकाश अनुरोध नहीं मिला"],
  [/\bRejection Reason\b/g, "अस्वीकृति का कारण"],
  [/\bEnter reason for rejection\b/g, "अस्वीकृति का कारण लिखें"],
  [/\bReject & Notify\b/g, "अस्वीकृत करें और सूचित करें"],
  [/\bAdd Note\b/g, "नोट जोड़ें"],

  [/\bExact Location\b/g, "सटीक स्थान"],
  [/\bAccuracy\b/g, "सटीकता"],
  [/\bOpen Map\b/g, "मैप खोलें"],
  [/\bEnable device permissions\b/g, "डिवाइस अनुमतियाँ सक्षम करें"],
  [/\bEnable Notifications\b/g, "सूचनाएँ सक्षम करें"],
  [/\bEnable Location\b/g, "लोकेशन सक्षम करें"],
  [/\bNot now\b/g, "अभी नहीं"],

  [/\bChats\b/g, "चैट"],
  [/\bcontacts\b/g, "संपर्क"],
  [/\bSearch Employee ID, name or mobile\b/g, "कर्मचारी आईडी, नाम या मोबाइल खोजें"],
  [/\bNo messages yet\b/g, "अभी कोई संदेश नहीं"],
  [/\bSelect an employee to start chat\b/g, "चैट शुरू करने के लिए कर्मचारी चुनें"],
  [/\bStart your conversation\b/g, "बातचीत शुरू करें"],
  [/\bType message\b/g, "संदेश लिखें"],
  [/\bonline\b/g, "ऑनलाइन"],
  [/\boffline\b/g, "ऑफलाइन"],

  [/\bDate of Birth\b/g, "जन्म तिथि"],
  [/\bDate of Joining\b/g, "जॉइनिंग तिथि"],
  [/\bDOB\b/g, "जन्म तिथि"],
  [/\bDOJ\b/g, "जॉइनिंग तिथि"],

  // Short/common UI labels after complete phrases.
  [/\bLogin\b/g, "लॉगिन"], [/\bLogout\b/g, "लॉगआउट"], [/\bPassword\b/g, "पासवर्ड"],
  [/\bDashboard\b/g, "डैशबोर्ड"], [/\bEmployees\b/g, "कर्मचारी"], [/\bEmployee\b/g, "कर्मचारी"],
  [/\bTeam\b/g, "टीम"], [/\bHome\b/g, "होम"], [/\bTools\b/g, "टूल्स"],
  [/\bLeave\b/g, "अवकाश"], [/\bHelp\b/g, "सहायता"], [/\bReporting\b/g, "रिपोर्टिंग"],
  [/\bNotifications\b/g, "सूचनाएँ"], [/\bChat\b/g, "चैट"], [/\bPermissions\b/g, "अनुमतियाँ"],
  [/\bUpload\b/g, "अपलोड"], [/\bSearch\b/g, "खोजें"], [/\bRefresh\b/g, "रिफ्रेश"],
  [/\bSave\b/g, "सेव करें"], [/\bCancel\b/g, "रद्द करें"], [/\bClose\b/g, "बंद करें"],
  [/\bEdit\b/g, "संपादित करें"], [/\bDelete\b/g, "हटाएँ"], [/\bView\b/g, "देखें"], [/\bAction\b/g, "कार्रवाई"],
  [/\bStatus\b/g, "स्थिति"], [/\bActive\b/g, "सक्रिय"], [/\bInactive\b/g, "निष्क्रिय"],
  [/\bName\b/g, "नाम"], [/\bMobile\b/g, "मोबाइल"], [/\bDesignation\b/g, "पद"], [/\bDepartment\b/g, "विभाग"],
  [/\bBranch\b/g, "शाखा"], [/\bFloor\b/g, "फ्लोर"], [/\bScope\b/g, "दायरा"],
  [/\bFrom\b/g, "से"], [/\bTo\b/g, "तक"], [/\bSubmitting\.\.\./g, "भेजा जा रहा है..."],
  [/\bAll\b/g, "सभी"], [/\bPending\b/g, "लंबित"], [/\bApproved\b/g, "स्वीकृत"], [/\bRejected\b/g, "अस्वीकृत"],
  [/\bApprove\b/g, "स्वीकृत करें"], [/\bReject\b/g, "अस्वीकृत करें"], [/\bCompleted\b/g, "पूर्ण"],
  [/\bDecision\b/g, "निर्णय"], [/\bReason\b/g, "कारण"], [/\bDays\b/g, "दिन"], [/\bDay\b/g, "दिन"],
  [/\bManager\b/g, "मैनेजर"], [/\bEarned\b/g, "अर्जित"], [/\bUsed\b/g, "उपयोग"], [/\bBalance\b/g, "शेष"],
  [/\bLoading\b/g, "लोड हो रहा है"], [/\bRejecting\.\.\./g, "अस्वीकृत किया जा रहा है..."],
  [/\bDate\b/g, "तिथि"], [/\bMonth\b/g, "माह"], [/\bYear\b/g, "वर्ष"], [/\bHistory\b/g, "इतिहास"],
  [/\bProfile\b/g, "प्रोफ़ाइल"], [/\bDetails\b/g, "विवरण"], [/\bNotes\b/g, "नोट्स"],
  [/\bMessage\b/g, "संदेश"], [/\bSend\b/g, "भेजें"], [/\bFilter\b/g, "फ़िल्टर"], [/\bClear\b/g, "साफ़ करें"],
  [/\bDownload\b/g, "डाउनलोड"], [/\bPrint\b/g, "प्रिंट"], [/\bYes\b/g, "हाँ"], [/\bNo\b/g, "नहीं"]
];

function translateUiText(value: string) {
  let output = value;
  for (const [pattern, replacement] of HINDI_UI_REPLACEMENTS) output = output.replace(pattern, replacement);
  return output;
}

type UiLanguage = "en" | "hi";

function storedLanguage(): UiLanguage {
  if (typeof window === "undefined") return "en";
  return window.localStorage.getItem("motisons-language") === "hi" ? "hi" : "en";
}

function setStoredLanguage(language: UiLanguage) {
  window.localStorage.setItem("motisons-language", language);
  window.dispatchEvent(new CustomEvent("motisons-language-change", { detail: language }));
}

function LanguageRuntime() {
  const [language, setLanguage] = useState<UiLanguage>(() => storedLanguage());
  const originalText = useRef(new WeakMap<Text, string>());
  const originalAttributes = useRef(new WeakMap<Element, Record<string, string>>());

  useEffect(() => {
    const onLanguageChange = (event: Event) => {
      const next = (event as CustomEvent<UiLanguage>).detail;
      setLanguage(next === "hi" ? "hi" : "en");
    };
    window.addEventListener("motisons-language-change", onLanguageChange);
    return () => window.removeEventListener("motisons-language-change", onLanguageChange);
  }, []);

  useEffect(() => {
    window.localStorage.setItem("motisons-language", language);
    document.documentElement.lang = language === "hi" ? "hi" : "en";

    const applyToElement = (root: ParentNode) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let node: Node | null = walker.nextNode();
      while (node) {
        const textNode = node as Text;
        const parent = textNode.parentElement;
        if (parent && !parent.closest("[data-no-translate]") && !["SCRIPT", "STYLE"].includes(parent.tagName)) {
          const current = textNode.nodeValue || "";
          if (!originalText.current.has(textNode)) originalText.current.set(textNode, current);
          const english = originalText.current.get(textNode) || current;
          const translated = language === "hi" ? translateUiText(english) : english;
          if (textNode.nodeValue !== translated) textNode.nodeValue = translated;
        }
        node = walker.nextNode();
      }

      const elements = root instanceof Element ? [root, ...Array.from(root.querySelectorAll("*"))] : Array.from(root.querySelectorAll("*"));
      for (const element of elements) {
        if (element.closest("[data-no-translate]")) continue;
        const attrs = ["placeholder", "title", "aria-label"];
        let originals = originalAttributes.current.get(element);
        if (!originals) {
          originals = {};
          originalAttributes.current.set(element, originals);
        }
        for (const attr of attrs) {
          if (!element.hasAttribute(attr)) continue;
          if (!(attr in originals)) originals[attr] = element.getAttribute(attr) || "";
          const english = originals[attr];
          const translated = language === "hi" ? translateUiText(english) : english;
          if (element.getAttribute(attr) !== translated) element.setAttribute(attr, translated);
        }
      }
    };

    applyToElement(document.body);
    const observer = new MutationObserver(mutations => {
      for (const mutation of mutations) {
        for (const node of Array.from(mutation.addedNodes)) {
          if (node instanceof Element || node instanceof DocumentFragment) applyToElement(node);
          else if (node.nodeType === Node.TEXT_NODE && node.parentElement) applyToElement(node.parentElement);
        }
        if (mutation.type === "characterData" && mutation.target.parentElement) {
          const textNode = mutation.target as Text;
          const value = textNode.nodeValue || "";
          const previousEnglish = originalText.current.get(textNode);

          if (language === "en") {
            originalText.current.set(textNode, value);
          } else {
            if (previousEnglish === undefined || (value !== previousEnglish && value !== translateUiText(previousEnglish))) {
              originalText.current.set(textNode, value);
            }
            const english = originalText.current.get(textNode) || value;
            const translated = translateUiText(english);
            if (translated !== value) textNode.nodeValue = translated;
          }
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [language]);

  return null;
}

function LanguageToggle() {
  const [language, setLanguage] = useState<UiLanguage>(() => storedLanguage());

  function choose(next: UiLanguage) {
    setLanguage(next);
    setStoredLanguage(next);
  }

  return (
    <div data-no-translate className="language-switch">
      <button type="button" className={language === "en" ? "primary small" : "light small"} onClick={() => choose("en")}>English</button>
      <button type="button" className={language === "hi" ? "primary small" : "light small"} onClick={() => choose("hi")}>हिंदी</button>
    </div>
  );
}

function initialSection(user: User): Section {
  const fallback: Section = user.role === "EMPLOYEE" ? "profile" : "dashboard";
  if (typeof window === "undefined") return fallback;
  const requested = new URLSearchParams(window.location.search).get("section") as Section | null;
  const common: Section[] = [
  "leaveRequests",
  "helpTickets",
  "reporting",
  "notifications",
  "chat"
];
  if (requested === "recruitment" && (user.role === "ADMIN" || user.role === "HR")) return requested;
  if (requested === "dailyQuiz" && (["ADMIN", "HR", "EMPLOYEE"].includes(user.role))) return requested;
  if (requested === "assetHandover" && user.role !== "EMPLOYEE") return requested;
  if (requested && common.includes(requested)) return requested;
  return fallback;
}

function hrSectionAllowed(section: Section, permissions: Record<string, string>) {
  if (section === "dailyQuiz") return true;
  if (section === "recruitment") return true;
  if (section === "incentiveReports") return false;
  const enabled = (key: string) => permissions[key] === "true";
  const rules: Partial<Record<Section, boolean>> = {
    dashboard: enabled("hrMenuDashboard"),
    employees: enabled("hrMenuEmployees"),
    add: enabled("hrMenuAddUpload") && (enabled("hrCanAddEmployee") || enabled("hrCanUploadLeaves")),
    leaveRequests: enabled("hrMenuLeaveRequests"),
helpTickets: enabled("hrMenuHelpTickets"),
reporting: enabled("hrMenuReporting"),
    assetHandover: enabled("hrMenuAssetHandover"),
    reminder: enabled("hrMenuReminder"),
    notifications: enabled("hrMenuNotifications"),
    chat: enabled("hrMenuChat"),
    reset: enabled("hrMenuResetPassword") && enabled("hrCanResetPassword"),
    loginHistory: enabled("hrMenuLoginExport") && (enabled("hrCanViewLoginHistory") || enabled("hrCanExportData")),
    recycle: enabled("hrMenuRecycleBin") && enabled("hrCanManageRecycleBin")
  };
  return Boolean(rules[section]);
}

function firstHrSection(permissions: Record<string, string>): Section {
  const order: Section[] = [
    "dashboard",
    "employees",
    "add",
    "leaveRequests",
    "helpTickets",
"reporting",
    "assetHandover",
    "reminder",
    "notifications",
    "chat",
    "reset",
    "loginHistory",
    "recycle"
  ];

  return order.find(item => hrSectionAllowed(item, permissions)) || "dashboard";
}

async function api(url: string, options?: RequestInit, feedback: "foreground" | "background" = "foreground") {
  const finishLoading = feedback === "background" ? () => {} : beginDataLoad();
  try {
  let res: Response;
  try {
    res = await fetch(url, options);
  } catch (error) {
    if (typeof window !== "undefined" && isNetworkFailure(error)) {
      window.dispatchEvent(new Event("motisons-network-unavailable"));
    }
    throw error;
  }
  const json = await res.json();
  if (!json.ok) {
    const message = json.error || "Error";
    showToast(message, "error");
    throw new Error(message);
  }
  return json.data;
  } finally { finishLoading(); }
}

function isNetworkFailure(error: unknown) {
  const message = String((error as any)?.message || error || "").toLowerCase();
  return error instanceof TypeError || /failed to fetch|unable to fetch|network|load failed/.test(message);
}

type ToastKind = "success" | "error" | "info";

function showToast(message: string, kind: ToastKind = "info") {
  if (typeof window === "undefined" || !message) return;
  window.dispatchEvent(new CustomEvent("motisons-toast", { detail: { message, kind } }));
}

let confirmRequestId = 0;
const confirmResolvers = new Map<number, (value: boolean) => void>();

function requestConfirm(title: string, message: string, confirmLabel = "Confirm"): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  const id = ++confirmRequestId;
  return new Promise(resolve => {
    confirmResolvers.set(id, resolve);
    window.dispatchEvent(new CustomEvent("motisons-confirm", { detail: { id, title, message, confirmLabel } }));
  });
}

function avatar(u?: User | null, big = false) {
  const cls = big ? "avatar avatar-big" : "avatar";
  const initial = (u?.name || "?").charAt(0).toUpperCase();

  if (u?.photoUrl) {
    const src = u.photoUrl.startsWith("data:")
      ? u.photoUrl
      : `${u.photoUrl}?v=${u.updatedAt || ""}`;

    return <div className={`${cls} avatar-wrap`}><img src={src} alt={u.name} className="profile-photo-preview-trigger" onClick={event => {
      if (typeof window === "undefined") return;
      const previewEvent = new CustomEvent("motisons-profile-photo-preview", {
        detail: { user: u, src, name: u.name },
        cancelable: true
      });
      const previewOpened = !window.dispatchEvent(previewEvent);
      if (previewOpened) {
        event.preventDefault();
        event.stopPropagation();
      }
    }} onKeyDown={event => {
      if ((event.key !== "Enter" && event.key !== " ") || typeof window === "undefined") return;
      const previewEvent = new CustomEvent("motisons-profile-photo-preview", {
        detail: { user: u, src, name: u.name },
        cancelable: true
      });
      const previewOpened = !window.dispatchEvent(previewEvent);
      if (previewOpened) {
        event.preventDefault();
        event.stopPropagation();
      }
    }} tabIndex={0} role="button" aria-label={`View ${u.name} profile photo`} onError={e => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} /><span>{initial}</span></div>;
  }

  return <div className={cls}>{initial}</div>;
}

function mobileUrl(mobile?: string) {
  const num = String(mobile || "").replace(/\D/g, "");
  return num ? `https://wa.me/91${num.slice(-10)}` : "#";
}

function periodParts(doj?: string, exitDate?: string) {
  if (!doj) return null;
  const [d, m, y] = doj.split("/").map(Number);
  const start = new Date(y, m - 1, d);
  const end = exitDate ? (() => { const [ed, em, ey] = exitDate.split("/").map(Number); return new Date(ey, em - 1, ed); })() : new Date();
  if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) return null;
  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();
  if (days < 0) { months--; days += 30; }
  if (months < 0) { years--; months += 12; }
  return { years, months, days };
}

function workingPeriod(doj?: string, exitDate?: string) {
  const parts = periodParts(doj, exitDate);
  return parts ? `${parts.years} Years ${parts.months} Month ${parts.days} Day` : "-";
}

function totalWorkingPeriod(history: any[], doj?: string, exitDate?: string) {
  const cycles = history?.length ? history : [{ joiningDate: doj, exitDate, current: !exitDate }];
  let years = 0;
  let months = 0;
  let days = 0;

  for (const cycle of cycles) {
    const parts = periodParts(cycle.joiningDate, cycle.current ? undefined : cycle.exitDate);
    if (!parts) continue;
    years += parts.years;
    months += parts.months;
    days += parts.days;
  }

  months += Math.floor(days / 30);
  days %= 30;
  years += Math.floor(months / 12);
  months %= 12;

  return `${years} Years ${months} Month ${days} Day`;
}

function toDateInputValue(value?: string) {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const match = value.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
  if (!match) return "";
  const [, day, month, year] = match;
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}

function isOnline(u?: User | null) {
  if (!u?.lastSeenAt) return false;
  return Date.now() - new Date(u.lastSeenAt).getTime() < 2 * 60 * 1000;
}


function ForgotPasswordModal({ mobile, onClose }: { mobile: string; onClose: () => void }) {
  const [step, setStep] = useState<"mobile" | "otp" | "password" | "done">("mobile");
  const [registeredMobile, setRegisteredMobile] = useState(mobile.replace(/\D/g, "").slice(-10));
  const [requestId, setRequestId] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function post(url: string, body: any) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
      cache: "no-store"
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.ok) throw new Error(json.error || "Request failed.");
    return json.data;
  }

  async function sendOtp(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setMessage("Sending OTP on WhatsApp...");
    try {
      const data = await post("/api/auth/forgot-password/request", { mobile: registeredMobile });
      setRequestId(data.requestId);
      setStep("otp");
      setMessage("OTP sent to your registered WhatsApp number. It is valid for 10 minutes.");
    } catch (error: any) {
      setMessage(error?.message || "Unable to send OTP.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setMessage("Verifying OTP...");
    try {
      const data = await post("/api/auth/forgot-password/verify", { requestId, otp });
      setResetToken(data.resetToken);
      setStep("password");
      setMessage("OTP verified. Set your new 6-character password.");
    } catch (error: any) {
      setMessage(error?.message || "Unable to verify OTP.");
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword(e?: React.FormEvent) {
    e?.preventDefault();
    if (password.length !== 6) {
      setMessage("Password must be exactly 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setMessage("New password and confirm password do not match.");
      return;
    }
    setBusy(true);
    setMessage("Updating password...");
    try {
      await post("/api/auth/forgot-password/reset", { requestId, resetToken, password, confirmPassword });
      setStep("done");
      setMessage("Password changed successfully. You can now login with your new password.");
    } catch (error: any) {
      setMessage(error?.message || "Unable to reset password.");
    } finally {
      setBusy(false);
    }
  }

  return <div
    role="dialog"
    aria-modal="true"
    aria-label="Forgot password"
    onClick={onClose}
    style={{ position: "fixed", inset: 0, zIndex: 10020, background: "rgba(8,30,48,.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 18 }}
  >
    <div onClick={e => e.stopPropagation()} style={{ position: "relative", width: "min(94vw,520px)", background: "#fff", border: "1px solid #b9def5", borderRadius: 22, boxShadow: "0 24px 70px rgba(7,51,82,.28)", padding: "28px 26px", color: "#08243b" }}>
      <button type="button" onClick={onClose} aria-label="Close" style={{ position: "absolute", right: 14, top: 12, width: 36, height: 36, borderRadius: 10, border: "1px solid #ffd0d0", background: "#fff1f1", color: "#d92d2d", fontSize: 22, fontWeight: 800, cursor: "pointer" }}>×</button>
      <h2 style={{ margin: "0 42px 8px 0", color: "#0869ad", fontSize: 27 }}>Forgot Password</h2>
      <p style={{ margin: "0 0 20px", color: "#66788a", lineHeight: 1.5 }}>Reset your password using the OTP sent to your registered WhatsApp number.</p>

      {step === "mobile" && <form onSubmit={sendOtp}>
        <label>Registered Mobile Number</label>
        <input inputMode="numeric" value={registeredMobile} onChange={e => setRegisteredMobile(e.target.value.replace(/\D/g, "").slice(0, 12))} placeholder="Enter registered mobile number" autoFocus />
        <button type="submit" className="primary" disabled={busy || registeredMobile.length < 10} style={{ width: "100%", marginTop: 14 }}>{busy ? "Sending..." : "Send OTP"}</button>
      </form>}

      {step === "otp" && <form onSubmit={verifyOtp}>
        <label>Enter OTP</label>
        <input inputMode="numeric" value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6-digit OTP" autoFocus />
        <button type="submit" className="primary" disabled={busy || otp.length !== 6} style={{ width: "100%", marginTop: 14 }}>{busy ? "Verifying..." : "Verify OTP"}</button>
        <button type="button" className="light" disabled={busy} onClick={sendOtp} style={{ width: "100%", marginTop: 10 }}>Resend OTP</button>
      </form>}

      {step === "password" && <form onSubmit={resetPassword}>
        <label>New Password</label>
        <input type="password" maxLength={6} value={password} onChange={e => setPassword(e.target.value.slice(0, 6))} placeholder="Exactly 6 characters" autoFocus />
        <label style={{ marginTop: 12 }}>Confirm New Password</label>
        <input type="password" maxLength={6} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value.slice(0, 6))} placeholder="Re-enter new password" />
        <button type="submit" className="primary" disabled={busy || password.length !== 6 || confirmPassword.length !== 6} style={{ width: "100%", marginTop: 14 }}>{busy ? "Updating..." : "Set New Password"}</button>
      </form>}

      {step === "done" && <button type="button" className="primary" onClick={onClose} style={{ width: "100%" }}>Back to Login</button>}
      {message && <div className={step === "done" ? "msg success" : "msg warn"} style={{ marginTop: 14 }}>{message}</div>}
    </div>
  </div>;
}

function DashboardAppInner() {
  const [session, setSession] = useState<User | null>(null);
  const [login, setLogin] = useState({ username: "", password: "" });
  const [loginErr, setLoginErr] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [invalidLoginCount, setInvalidLoginCount] = useState(0);
  const [showFirstLoginSupport, setShowFirstLoginSupport] = useState(false);
  const [forgotEligible, setForgotEligible] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [welcomeEmployee, setWelcomeEmployee] = useState<User | null>(null);
  const [section, setSection] = useState<Section>("dashboard");
  const [dashboardFilter, setDashboardFilter] = useState("All Employees");
  const [dashboardQuick, setDashboardQuick] = useState({ q: "", status: "All", designation: "All", department: "All" });
  const [hrMobileFiltersOpen, setHrMobileFiltersOpen] = useState(false);
  const [employees, setEmployees] = useState<User[]>([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [filters, setFilters] = useState({ q: "", status: "All", designation: "All", department: "All", branch: "All" });
  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [profilePhotoPreview, setProfilePhotoPreview] = useState<{ src: string; name: string } | null>(null);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [profileLeaves, setProfileLeaves] = useState<LeaveInfo | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [schemeVisibleEmployeeId, setSchemeVisibleEmployeeId] = useState("");
  const [notice, setNotice] = useState("");
  const [employeeFeatures, setEmployeeFeatures] = useState({ profileLeavesVisible: false, employeeChatVisible: false });
  useEffect(() => {
    if (session?.role !== "ADMIN" || session.mustChangePassword) return;
    // The server deduplicates this approved, one-time employee announcement.
    api("/api/attendance-calendar/announcement", { method: "POST" }).catch(error => setNotice(`Calendar announcement: ${error.message || "Could not send notification."}`));
  }, [session?.id, session?.role, session?.mustChangePassword]);
  useEffect(() => {
    if (!session || session.mustChangePassword || !["ADMIN", "HR"].includes(session.role)) return;
    let stopped = false, running = false;
    async function checkReminders() {
      if (running || stopped) return;
      running = true;
      try {
        let cursor = "";
        for (let page = 0; page < 20 && !stopped; page++) {
          const response = await fetch(`/api/leave-reminders${cursor ? `?${new URLSearchParams({ cursor })}` : ""}`, { method: "POST", cache: "no-store" });
          const result = await response.json();
          if (!response.ok || !result.ok || !result.data?.nextCursor) break;
          cursor = result.data.nextCursor;
        }
      } catch { /* The scheduled server check can retry; don't interrupt dashboard use. */ }
      finally { running = false; }
    }
    void checkReminders();
    const timer = window.setInterval(checkReminders, 15 * 60000);
    return () => { stopped = true; window.clearInterval(timer); };
  }, [session?.id, session?.role, session?.mustChangePassword]);
const [
  employeeReportingEnabled,
  setEmployeeReportingEnabled
] = useState(false);
  const [rolePermissions, setRolePermissions] = useState<any>({
    hrMenuDashboard: "true",
    hrMenuEmployees: "true",
    hrMenuAddUpload: "true",
    hrMenuLeaveRequests: "true",
hrMenuHelpTickets: "true",
hrMenuReporting: "true",
    hrMenuAssetHandover: "true",
    hrMenuReminder: "true",
    hrMenuNotifications: "true",
    hrMenuChat: "true",
    hrMenuResetPassword: "true",
    hrMenuLoginExport: "true",
    hrMenuRecycleBin: "true",
    hrCanAddEmployee: "true",
    hrCanEditEmployee: "true",
    hrCanDeleteEmployee: "false",
    hrCanResetPassword: "false",
    hrCanUploadLeaves: "true",
    hrCanReviewLeaveRequests: "true",
hrCanManageHelpTickets: "true",
hrCanManageReports: "true",
    hrCanManageAssetHandover: "true",
    hrCanCreateNotifications: "true",
    hrCanViewLoginHistory: "true",
    hrCanExportData: "true",
    hrCanManageRecycleBin: "true"
  });
  const [employeeListPage, setEmployeeListPage] = useState(1);
  const employeeEditScrollRef = useRef({ windowTop: 0, tableTop: 0, tableLeft: 0 });

  function openEmployeeEdit(user: User) {
    const tableScroll = document.querySelector<HTMLElement>(".employees-section .employee-data-table .table-wrap");
    employeeEditScrollRef.current = {
      windowTop: window.scrollY || document.documentElement.scrollTop || 0,
      tableTop: tableScroll?.scrollTop || 0,
      tableLeft: tableScroll?.scrollLeft || 0
    };
    setEditUser(user);
  }

  async function finishEmployeeEdit() {
    setEditUser(null);
    await loadEmployees();
    const restoreEmployeeListPosition = () => {
      const saved = employeeEditScrollRef.current;
      const tableScroll = document.querySelector<HTMLElement>(".employees-section .employee-data-table .table-wrap");
      if (tableScroll) {
        tableScroll.scrollTop = saved.tableTop;
        tableScroll.scrollLeft = saved.tableLeft;
      }
      window.scrollTo({ top: saved.windowTop, left: 0, behavior: "auto" });
    };
    window.requestAnimationFrame(() => window.requestAnimationFrame(restoreEmployeeListPosition));
    window.setTimeout(restoreEmployeeListPosition, 120);
  }

  async function updateEmployeeFeature(key: "profileLeavesVisible" | "employeeChatVisible", value: boolean) {
    const data = await api("/api/feature-settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [key]: value })
    });
    setEmployeeFeatures({
      profileLeavesVisible: Boolean(data.settings?.profileLeavesVisible),
      employeeChatVisible: Boolean(data.settings?.employeeChatVisible)
    });
    showToast(value ? "Feature enabled for employees." : "Feature hidden from employees.", "success");
  }

  async function loadMe() {
    const data = await api("/api/auth/me");
    if (data.user) {
      setMenuOpen(false);
      setSession(data.user);
      setSection(initialSection(data.user));
    }
  }

  async function loadEmployees(showLoader = true) {
  if (showLoader) {
    setEmployeesLoading(true);
  }

  try {
    const data = await api("/api/employees", undefined, showLoader ? "foreground" : "background");
    setEmployees(data.employees);
  } finally {
    if (showLoader) {
      setEmployeesLoading(false);
    }
  }
}

  useEffect(() => {
    const stopWatching = watchOfflineStatus(offline => {
      setIsOffline(offline);
      if (!offline) setLoginErr(current => /internet connection/i.test(current) ? "" : current);
    });
    loadMe().catch(error => {
      if (isNetworkFailure(error)) window.dispatchEvent(new Event("motisons-network-unavailable"));
    });
    return stopWatching;
  }, []);
  useEffect(() => {
    if (!session || session.mustChangePassword) return;
    let cancelled = false;

    const refresh = async () => {
      try {
        const data = await api("/api/feature-settings", undefined, "background");
        if (!cancelled) {
          setEmployeeFeatures({
            profileLeavesVisible: Boolean(data.settings?.profileLeavesVisible),
            employeeChatVisible: Boolean(data.settings?.employeeChatVisible)
          });
        }
      } catch {
        // Keep the last known visibility state if refresh fails.
      }
    };

    refresh();
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [session?.id, session?.mustChangePassword]);

  useEffect(() => {
    if (session?.role === "EMPLOYEE" && !employeeFeatures.employeeChatVisible && section === "chat") {
      setSection("profile");
    }
  }, [session?.role, employeeFeatures.employeeChatVisible, section]);

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    const previousTouchAction = document.body.style.touchAction;
    document.body.style.overflow = "hidden";
    document.body.style.touchAction = "none";
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.touchAction = previousTouchAction;
    };
  }, [menuOpen]);

  // Feature starts HIDDEN for every employee until Admin grants permission.
  // Visibility is checked against the backend, including when the browser regains focus.
  useEffect(() => {
    if (!session || session.role !== "EMPLOYEE" || session.mustChangePassword) {
      setSchemeVisibleEmployeeId("");
      return;
    }
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch("/api/permissions/schemes/access", { cache: "no-store" });
        const json = await response.json();
        const visible = Boolean(response.ok && json?.ok && json?.data?.visible);
        if (!active) return;
        setSchemeVisibleEmployeeId(visible ? session.id : "");
        if (!visible) setSection(current => current === "schemes" ? "profile" : current);
      } catch {
        if (!active) return;
        setSchemeVisibleEmployeeId("");
        setSection(current => current === "schemes" ? "profile" : current);
      }
    };
    refresh();
    const timer = window.setInterval(refresh, 60_000);
    window.addEventListener("focus", refresh);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [session?.id, session?.role, session?.mustChangePassword]);

  useEffect(() => {
    if (!session || session.mustChangePassword) return;
    loadEmployees().catch(e => setNotice(e.message));
    if (session.role === "ADMIN" || session.role === "HR") {
      api("/api/permissions").then(d => {
        setRolePermissions(d.permissions);
        if (session.role === "HR") setSection(current => hrSectionAllowed(current, d.permissions) ? current : firstHrSection(d.permissions));
      }).catch(() => null);
    }
  }, [session]);

useEffect(() => {
  if (!session || session.role !== "EMPLOYEE") {
    setEmployeeReportingEnabled(false);
    return;
  }

  let cancelled = false;

  async function checkReporting() {
    try {
      const data = await api("/api/employee-reports", undefined, "background");

      if (!cancelled) {
        setEmployeeReportingEnabled(
          Boolean(data.employee?.reportingRequired)
        );
      }
    } catch {
      if (!cancelled) {
        setEmployeeReportingEnabled(false);
      }
    }
  }

  checkReporting();

  const onFocus = () => {
    checkReporting();
  };

  window.addEventListener("focus", onFocus);

  return () => {
    cancelled = true;
    window.removeEventListener("focus", onFocus);
  };
}, [session?.id, session?.role]);




  useEffect(() => {
    if (!session || session.mustChangePassword) {
      setProfilePhotoPreview(null);
      return;
    }

    const activeSession = session;

    function canPreviewProfilePhoto(target?: User | null) {
      if (!target) return false;
      if (activeSession.role === "ADMIN" || activeSession.role === "HR") return true;
      if (target.id === activeSession.id || target.mobile === activeSession.mobile) return true;
      if (!activeSession.isFloorManager || target.role !== "EMPLOYEE") return false;

      const scope = activeSession.managerScope || "FLOOR";
      if (scope === "BRANCH") return Boolean(activeSession.branch && target.branch === activeSession.branch);
      if (scope === "DEPARTMENT") return Boolean(activeSession.department && target.department === activeSession.department);
      return Boolean(activeSession.branch && activeSession.floor && target.branch === activeSession.branch && target.floor === activeSession.floor);
    }

    function onProfilePhotoPreview(event: Event) {
      const customEvent = event as CustomEvent<{ user?: User; src?: string; name?: string }>;
      const target = customEvent.detail?.user;
      const src = customEvent.detail?.src;
      if (!src || !canPreviewProfilePhoto(target)) return;
      customEvent.preventDefault();
      setProfilePhotoPreview({ src, name: customEvent.detail?.name || target?.name || "Profile photo" });
    }

    function onEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setProfilePhotoPreview(null);
    }

    window.addEventListener("motisons-profile-photo-preview", onProfilePhotoPreview as EventListener);
    window.addEventListener("keydown", onEscape);
    return () => {
      window.removeEventListener("motisons-profile-photo-preview", onProfilePhotoPreview as EventListener);
      window.removeEventListener("keydown", onEscape);
    };
  }, [session]);

  useEffect(() => {
    if (!session) return;
    const inactivityMs = 30 * 60 * 1000;
    let timer = window.setTimeout(handleInactive, inactivityMs);

    function resetTimer() {
      window.clearTimeout(timer);
      timer = window.setTimeout(handleInactive, inactivityMs);
    }

    async function handleInactive() {
      await api("/api/auth/logout", { method: "POST" }).catch(() => null);
      setMenuOpen(false);
      setSession(null);
      setEmployees([]);
      setLoginErr("Session expired after 30 minutes of inactivity. Please login again.");
    }

    const events: (keyof WindowEventMap)[] = ["mousedown", "keydown", "scroll", "touchstart"];
    events.forEach(event => window.addEventListener(event, resetTimer, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach(event => window.removeEventListener(event, resetTimer));
    };
  }, [session]);


  useEffect(() => {
    const mobile = login.username.replace(/\D/g, "");
    setForgotEligible(false);
    if (mobile.length < 10) return;
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/auth/forgot-password/eligibility?mobile=${encodeURIComponent(mobile)}`, { cache: "no-store" });
        const json = await res.json().catch(() => ({}));
        setForgotEligible(Boolean(res.ok && json?.ok && json?.data?.eligible));
      } catch {
        setForgotEligible(false);
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [login.username]);

  async function submitLogin(e?: React.FormEvent) {
    e?.preventDefault();
    if (!window.navigator.onLine) {
      window.dispatchEvent(new Event("offline"));
      setLoginErr("No internet connection. Please connect mobile data or Wi-Fi and try again.");
      return;
    }
    setLoginErr("Logging in...");

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({
          ...login,
          deviceId: (() => {
            const key = "motisons-device-id";
            let value = localStorage.getItem(key) || "";
            if (!value) {
              value = typeof crypto !== "undefined" && "randomUUID" in crypto
                ? crypto.randomUUID()
                : `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
              localStorage.setItem(key, value);
            }
            return value;
          })(),
          deviceLabel: `${navigator.platform || "Device"} · ${navigator.userAgent.includes("Mobile") ? "Mobile" : "Desktop"}`
        }),
        cache: "no-store",
        signal: controller.signal
      });

      const text = await res.text();
      if (!text) throw new Error(`Login server returned an empty response (HTTP ${res.status}).`);

      let json: any;
      try {
        json = JSON.parse(text);
      } catch {
        throw new Error(`Login server returned an invalid response (HTTP ${res.status}).`);
      }

      if (!res.ok || !json.ok) {
        const errorMessage = json.error || `Login failed (HTTP ${res.status}).`;
        const normalizedUsername = login.username.trim().toLowerCase();
        const attemptKey = `motisons-first-login-invalid:${normalizedUsername}`;

        if (json.code === "FIRST_LOGIN_USE_1234") {
          // Any password other than 1234 gets guidance immediately and does not count.
          sessionStorage.removeItem(attemptKey);
          setInvalidLoginCount(0);
          setShowFirstLoginSupport(false);
        } else if (json.code === "FIRST_LOGIN_INVALID_USERNAME" && login.password.trim() === "1234") {
          // Count only Invalid Login attempts made with temporary password 1234.
          const storedCount = Number(sessionStorage.getItem(attemptKey) || "0");
          const nextCount = storedCount + 1;
          sessionStorage.setItem(attemptKey, String(nextCount));
          setInvalidLoginCount(nextCount);
          if (nextCount >= 3) setShowFirstLoginSupport(true);
        }
        throw new Error(errorMessage);
      }

      const successAttemptKey = `motisons-first-login-invalid:${login.username.trim().toLowerCase()}`;
      sessionStorage.removeItem(successAttemptKey);
      setInvalidLoginCount(0);
      setShowFirstLoginSupport(false);
      const data = json.data;
      if (data.loginAttemptId) sessionStorage.setItem("motisons-login-attempt-id", String(data.loginAttemptId));
      if (data.deviceId) localStorage.setItem("motisons-device-id", String(data.deviceId));
      setWelcomeEmployee(data.user.role === "EMPLOYEE" ? data.user : null);
      setMenuOpen(false);
      setSession(data.user);
      setLoginErr("");
      setSection(initialSection(data.user));
    } catch (err: any) {
      if (isNetworkFailure(err)) {
        window.dispatchEvent(new Event("motisons-network-unavailable"));
        setLoginErr("Unable to connect. Please check your internet connection and try again.");
      }
      else if (err?.name === "AbortError") setLoginErr("Login server is not responding. Please check your internet connection and try again.");
      else setLoginErr(err?.message || "Login failed.");
    } finally {
      window.clearTimeout(timeout);
    }
  }

  useEffect(() => {
    if (!showFirstLoginSupport) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowFirstLoginSupport(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showFirstLoginSupport]);

  async function logout() {
    await api("/api/auth/logout", { method: "POST" });
    setMenuOpen(false);
    setSession(null);
    setEmployees([]);
  }

  async function retryConnection() {
    if (!window.navigator.onLine) {
      window.dispatchEvent(new Event("offline"));
      setLoginErr("No internet connection. Please connect mobile data or Wi-Fi and try again.");
      return;
    }
    setIsOffline(false);
    setLoginErr("");
    window.location.reload();
  }

  async function loadProfileLeaves(u: User) {
    setProfileLeaves(null);
    setProfileLoading(true);
    try {
      const data = await api(`/api/employees/${u.id}/leaves`);
      setProfileLeaves(data);
    } catch (e: any) { setNotice(e.message); }
    setProfileLoading(false);
  }

  async function openProfile(u: User) {
    setProfileUser(u);
    await loadProfileLeaves(u);
  }

  useEffect(() => {
    if (notice) showToast(notice, "error");
  }, [notice]);

  if (!session) {
    return <><LanguageToggle /><div className="login-page"><form className="login-card" onSubmit={submitLogin}>
      <div className="logo-box">MS</div>
      <h1>Login</h1>
      <label>Username / Mobile</label><input value={login.username} onChange={e => {
        const nextUsername = e.target.value;
        setLogin({ ...login, username: nextUsername });
        const attemptKey = `motisons-first-login-invalid:${nextUsername.trim().toLowerCase()}`;
        setInvalidLoginCount(Number(sessionStorage.getItem(attemptKey) || "0"));
        setShowFirstLoginSupport(false);
      }} autoFocus />
      <label>Password</label>
      <div style={{ position: "relative" }}>
        <input
          type={showLoginPassword ? "text" : "password"}
          value={login.password}
          onChange={e => setLogin({ ...login, password: e.target.value })}
          style={{ paddingRight: 52 }}
        />
        <button
          type="button"
          onClick={() => setShowLoginPassword(v => !v)}
          aria-label={showLoginPassword ? "Hide password" : "Show password"}
          title={showLoginPassword ? "Hide password" : "Show password"}
          style={{
            position: "absolute",
            right: 8,
            top: "50%",
            transform: "translateY(-50%)",
            width: 38,
            height: 38,
            border: 0,
            background: "transparent",
            color: "#0b5fa5",
            fontSize: 20,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          {showLoginPassword ? "🙈" : "👁️"}
        </button>
      </div>
      <button className="primary">Login</button>
      <button type="button" onClick={() => setShowForgotPassword(true)} style={{ marginTop: 10, border: 0, background: "transparent", color: "#0b6fb8", fontWeight: 800, cursor: "pointer", textDecoration: "underline", width: "100%" }}>Forgot Password?</button>
      {loginErr && (loginErr === "Logging in..." ? <FourDotsLoader label="Logging in…" /> : <div className="msg error">{loginErr}</div>)}
    </form>
    {showForgotPassword && <ForgotPasswordModal mobile={login.username} onClose={() => setShowForgotPassword(false)} />}
    {showFirstLoginSupport && (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Login or technical issue support"
        onClick={() => setShowFirstLoginSupport(false)}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 9999,
          background: "rgba(8, 30, 48, 0.52)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 18
        }}
      >
        <div
          onClick={event => event.stopPropagation()}
          style={{
            position: "relative",
            width: "min(92vw, 520px)",
            background: "#fff",
            border: "1px solid #b9def5",
            borderRadius: 22,
            boxShadow: "0 22px 70px rgba(7, 51, 82, 0.28)",
            padding: "28px 26px",
            color: "#08243b"
          }}
        >
          <button
            type="button"
            onClick={() => setShowFirstLoginSupport(false)}
            aria-label="Close"
            style={{
              position: "absolute",
              right: 14,
              top: 12,
              width: 36,
              height: 36,
              borderRadius: 10,
              border: "1px solid #ffd0d0",
              background: "#fff1f1",
              color: "#d92d2d",
              fontSize: 22,
              fontWeight: 800,
              cursor: "pointer"
            }}
          >
            ×
          </button>
          <h2 style={{ margin: "0 42px 14px 0", color: "#0869ad", fontSize: 26 }}>
            Login या Technical Issue?
          </h2>
          <p style={{ margin: "0 0 20px", lineHeight: 1.65, fontSize: 16 }}>
            ऐप में Login (Invalid Login), Personal Details या Leave Data से संबंधित किसी भी समस्या के लिए संपर्क करें:
          </p>
          <div style={{
            background: "#f1f9ff",
            border: "1px solid #c8e8fb",
            borderRadius: 16,
            padding: "16px 18px",
            lineHeight: 1.7,
            fontSize: 16
          }}>
            <strong style={{ display: "block", fontSize: 19, marginBottom: 6 }}>Ghanshyam Jangir (Design Cabin)</strong>
            <div>☎️ Cordless: 162 / 163</div>
            <div>📱 Mobile: 7240166001</div>
          </div>
        </div>
      </div>
    )}
    {isOffline && <OfflineNotice onRetry={retryConnection} />}</div></>;
  }

  if (welcomeEmployee) {
    return <EmployeeWelcome employee={welcomeEmployee} onComplete={() => setWelcomeEmployee(null)} />;
  }

  if (session.mustChangePassword) {
    return <PasswordChangePanel session={session} forced onChanged={setSession} onLogout={logout} />;
  }

  const isAdmin = session.role === "ADMIN" || session.role === "HR";
  const isSuperAdmin = session.role === "ADMIN";
  const isHr = session.role === "HR";
const isFloorManager =
  session.role === "EMPLOYEE" &&
  Boolean(session.isFloorManager);
  const hrAllowed = (key: string) => isSuperAdmin || rolePermissions[key] === "true";
  const showDashboard = hrAllowed("hrMenuDashboard");
  const showEmployees = hrAllowed("hrMenuEmployees");
  const showAddUpload = hrAllowed("hrMenuAddUpload");
  const showLeaveRequests = session.role === "EMPLOYEE" || hrAllowed("hrMenuLeaveRequests");
const showHelpTickets =
  session.role === "EMPLOYEE" || hrAllowed("hrMenuHelpTickets");
  const showReminder = hrAllowed("hrMenuReminder");
  const showNotifications = session.role === "EMPLOYEE" || hrAllowed("hrMenuNotifications");
  const showChat = session.role === "EMPLOYEE" ? employeeFeatures.employeeChatVisible : hrAllowed("hrMenuChat");
  const showSchemes = session.role === "EMPLOYEE" && schemeVisibleEmployeeId === session.id;
  const showResetPassword = hrAllowed("hrMenuResetPassword");
  const showLoginExport = hrAllowed("hrMenuLoginExport");
  const showRecycleBin = hrAllowed("hrMenuRecycleBin");
  const showAssetHandover = isAdmin && hrAllowed("hrMenuAssetHandover");
  const canAddEmployee = isSuperAdmin || rolePermissions.hrCanAddEmployee === "true";
  const canEditEmployee = isSuperAdmin || rolePermissions.hrCanEditEmployee === "true";
  const canDeleteEmployee = isSuperAdmin || rolePermissions.hrCanDeleteEmployee === "true";
  const canResetPassword = isSuperAdmin || rolePermissions.hrCanResetPassword === "true";
  const canUploadLeaves = isSuperAdmin || rolePermissions.hrCanUploadLeaves === "true";
  const canReviewLeaveRequests = isSuperAdmin || rolePermissions.hrCanReviewLeaveRequests === "true";
const canManageHelpTickets =
  isSuperAdmin || rolePermissions.hrCanManageHelpTickets === "true";
  const canCreateNotifications = isSuperAdmin || rolePermissions.hrCanCreateNotifications === "true";
  const canViewLoginHistory = isSuperAdmin || rolePermissions.hrCanViewLoginHistory === "true";
  const canExportData = isSuperAdmin || rolePermissions.hrCanExportData === "true";
  const canManageRecycleBin = isSuperAdmin || rolePermissions.hrCanManageRecycleBin === "true";
const showReporting =
  session.role === "EMPLOYEE"
    ? employeeReportingEnabled
    : hrAllowed(
        "hrMenuReporting"
      );

const canManageReports =
  isSuperAdmin ||
  rolePermissions
    .hrCanManageReports ===
    "true";

  // Admin user is only for system login/control. It should not be counted or shown as an employee.
  const employeeRows = employees.filter(e => e.role !== "ADMIN");
  const activeEmployeeRows = employeeRows.filter(e => String(e.status || "").toUpperCase() === "ACTIVE");
  const designations = Array.from(new Set(employeeRows.map(e => e.designation).filter(Boolean) as string[])).sort();
  const departments = Array.from(new Set(employeeRows.map(e => e.department).filter(Boolean) as string[])).sort();
  const branches = Array.from(new Set(employeeRows.map(e => e.branch).filter(Boolean) as string[])).sort();
  const filtered = employeeRows.filter(employee => {
    const query = filters.q.trim().toLowerCase();
    if (filters.status !== "All" && String(employee.status || "").toUpperCase() !== filters.status) return false;
    if (filters.designation !== "All" && employee.designation !== filters.designation) return false;
    if (filters.department !== "All" && employee.department !== filters.department) return false;
    if (filters.branch !== "All" && employee.branch !== filters.branch) return false;
    if (query && !`${employee.employeeCode || ""} ${employee.name} ${employee.mobile} ${employee.designation || ""} ${employee.department || ""} ${employee.branch || ""}`.toLowerCase().includes(query)) return false;
    return true;
  });
  const globalMatches = globalSearch.trim()
    ? employeeRows.filter(e => `${e.employeeCode || ""} ${e.name} ${e.mobile} ${e.designation || ""} ${e.department || ""} ${e.branch || ""}`.toLowerCase().includes(globalSearch.trim().toLowerCase())).slice(0, 8)
    : [];
  const sectionTitles: Record<Section, string> = {
    dailyQuiz: "Daily Jewellery Quiz",
    recruitment: "Recruitment & Interviews",
    assetHandover: "Asset Handover",
    dashboard: "Dashboard", employees: "Employees", add: "Add / Upload", leaves: "Leave Management", reminder: "Reminders", incentiveReports: "Incentive Reports",
    notifications: "Notifications", chat: "Chat", reset: "Reset Password", audit: "Audit Trail", loginHistory: "Login / Export",
    export: "Export Data", reports: "Leave Reports", permissions: "Permissions", recycle: "Recycle Bin", systemHealth: "System Health", profile: "My Profile", schemes: "Scheme & Incentives", changePassword: "Change Password",helpTickets: "Help Tickets",
reporting: session.role === "EMPLOYEE"
  ? "My Reports"
  : "Reporting Management",
floorTeam: "My Team",
    leaveRequests: "Leave Requests",
    officialDuty: "Official Duty"
  };

  function normalizedDesignation(e: User) {
    return String(e.designation || "").trim().toLowerCase();
  }

  function isSalespersonEmployee(e: User) {
    return normalizedDesignation(e) === "sales executive";
  }

  function isSeniorSalespersonEmployee(e: User) {
    return normalizedDesignation(e) === "sr. sales executive";
  }

  function isSupportingEmployee(e: User) {
    return normalizedDesignation(e) === "supporting sales";
  }

  function isAccountsEmployee(e: User) {
    const designation = normalizedDesignation(e);
    return designation === "accounts manager" || designation === "accounts executive";
  }

  function isHrEmployee(e: User) {
    return normalizedDesignation(e) === "hr manager";
  }

  const cards = [
    ["Total Employees", activeEmployeeRows.length],
    ["Salesperson", activeEmployeeRows.filter(isSalespersonEmployee).length],
    ["Sr. Salesperson", activeEmployeeRows.filter(isSeniorSalespersonEmployee).length],
    ["Supporting", activeEmployeeRows.filter(isSupportingEmployee).length],
    ["Accounts", activeEmployeeRows.filter(isAccountsEmployee).length],
    ["HR", activeEmployeeRows.filter(isHrEmployee).length]
  ];

  const dashboardRows = employeeRows.filter(e => {
    if (dashboardFilter === "Salesperson" && !isSalespersonEmployee(e)) return false;
    if (dashboardFilter === "Sr. Salesperson" && !isSeniorSalespersonEmployee(e)) return false;
    if (dashboardFilter === "Supporting" && !isSupportingEmployee(e)) return false;
    if (dashboardFilter === "Accounts" && !isAccountsEmployee(e)) return false;
    if (dashboardFilter === "HR" && !isHrEmployee(e)) return false;

    if (dashboardQuick.status !== "All" && String(e.status || "") !== dashboardQuick.status) return false;
    if (dashboardQuick.designation !== "All" && e.designation !== dashboardQuick.designation) return false;
    if (dashboardQuick.department !== "All" && e.department !== dashboardQuick.department) return false;
    if (dashboardQuick.q && !`${e.employeeCode || ""} ${e.name} ${e.mobile} ${e.designation || ""} ${e.department || ""} ${e.branch || ""}`.toLowerCase().includes(dashboardQuick.q.toLowerCase())) return false;
    return true;
  });

  function quizReturnHome() {
    const url = new URL(window.location.href);
    url.searchParams.delete("quizDate");
    const home = session?.role === "HR" ? firstHrSection(rolePermissions) : "profile";
    url.searchParams.set("section", home);
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    goto(home);
  }

  function goto(s: Section) {
    setSection(s);
    setMenuOpen(false);
    setGlobalSearch("");
    setGlobalSearchOpen(false);
    setFilters(current => ({ ...current, q: "" }));
    setDashboardQuick(current => ({ ...current, q: "" }));
    setEmployeeListPage(1);
    if (session?.role === "EMPLOYEE") setProfileUser(null);
    if (s === "employees" || s === "dashboard") loadEmployees(false).catch(() => null);
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }

  return <div className={isHr ? "app-shell admin-shell hr-shell" : isAdmin ? "app-shell admin-shell" : "app-shell employee-shell"}>
    <button className="mobile-menu" onClick={() => setMenuOpen(true)}>{isAdmin ? <DashboardIcon name="menu" /> : "☰"}</button>
    <aside className={`${menuOpen ? "sidebar open" : "sidebar"}${isAdmin ? " admin-mobile-tools" : ""}`}>
      <div className="brand"><div className="logo-small">MS</div><div><b>Employee System</b><span>{session.role} Panel</span></div><button className="mobile-tools-close" type="button" aria-label="Close tools" onClick={() => setMenuOpen(false)}>×</button></div>
      <nav>
        {isAdmin && showDashboard && <MenuItem panelIcons={isAdmin} label="Dashboard" icon="▣" active={section === "dashboard"} onClick={() => goto("dashboard")} mobileBottomDuplicate />}
        {isAdmin && !isHr && showEmployees && <MenuItem panelIcons={isAdmin} label="Employees Details" icon="☷" active={section === "employees"} onClick={() => goto("employees")} mobileBottomDuplicate />}
        {isAdmin && showAddUpload && (canAddEmployee || canUploadLeaves) && <MenuItem panelIcons={isAdmin} label="Add / Upload" icon="+" active={section === "add"} onClick={() => goto("add")} />}
{!isHr && showLeaveRequests && (
  <MenuItem panelIcons={isAdmin}
    label="Leave Requests"
    icon="✓"
    active={section === "leaveRequests"}
    onClick={() => goto("leaveRequests")}
    mobileBottomDuplicate={isAdmin}
  />
)}
<MenuItem panelIcons={isAdmin}
  label="Official Duty"
  icon="⌖"
  active={section === "officialDuty"}
  onClick={() => goto("officialDuty")}
/>
        {!isHr && showHelpTickets && (
  <MenuItem panelIcons={isAdmin}
    label="Help Tickets"
    icon="?"
    active={section === "helpTickets"}
    onClick={() => goto("helpTickets")}
    mobileBottomDuplicate={isAdmin}
  />
)}
{isAdmin && showReporting && (
  <MenuItem panelIcons={isAdmin}
    label="Reporting Management"
    icon="▤"
    active={
      section === "reporting"
    }
    onClick={() =>
      goto("reporting")
    }
  />
)}

        {showAssetHandover && <MenuItem panelIcons={isAdmin} label="Asset Handover" icon="▧" active={section === "assetHandover"} onClick={() => goto("assetHandover")} />}
        {isAdmin && showReminder && <MenuItem panelIcons={isAdmin} label="Reminder" icon="★" active={section === "reminder"} onClick={() => goto("reminder")} />}
        {showNotifications && <MenuItem panelIcons={isAdmin} label="Notification Center" icon="◴" active={section === "notifications"} onClick={() => goto("notifications")} mobileBottomDuplicate={isAdmin} />}
        {showChat && <MenuItem panelIcons={isAdmin} label="Chat" icon="✉" active={section === "chat"} onClick={() => goto("chat")} />}
        {isAdmin && showResetPassword && canResetPassword && <MenuItem panelIcons={isAdmin} label="Reset Password" icon="🔑" active={section === "reset"} onClick={() => goto("reset")} />}
        {isAdmin && showLoginExport && (canViewLoginHistory || canExportData) && <MenuItem panelIcons={isAdmin} label="Login / Export" icon="⇩" active={section === "loginHistory"} onClick={() => goto("loginHistory")} />}
        {(session.role === "ADMIN" || session.role === "HR") && <MenuItem panelIcons={isAdmin} label="Daily Jewellery Quiz" icon="💎" active={section === "dailyQuiz"} onClick={() => goto("dailyQuiz")} />}
        {session.role === "ADMIN" && <div data-no-translate><MenuItem panelIcons={isAdmin} label="Recruitment & Interviews" icon={<DashboardIcon name="team" />} active={section === "recruitment"} onClick={() => goto("recruitment")} /></div>}
        {session.role === "ADMIN" && <MenuItem panelIcons={isAdmin} label="Incentive Reports" icon="₹" active={section === "incentiveReports"} onClick={() => goto("incentiveReports")} />}
        {isSuperAdmin && <MenuItem panelIcons={isAdmin} label="Permissions" icon="⚙" active={section === "permissions"} onClick={() => goto("permissions")} />}
        {isAdmin && showRecycleBin && canManageRecycleBin && <MenuItem panelIcons={isAdmin} label="Recycle Bin" icon="♻" active={section === "recycle"} onClick={() => goto("recycle")} />}

{session.role === "EMPLOYEE" &&
  showReporting && (
    <MenuItem panelIcons={isAdmin}
      label="Reporting"
      icon="▤"
      active={
        section === "reporting"
      }
      onClick={() =>
        goto("reporting")
      }
    />
  )}

{isFloorManager && (
  <MenuItem panelIcons={isAdmin}
    label="My Team"
    icon="☷"
    active={section === "floorTeam"}
    onClick={() => goto("floorTeam")}
  />
)}

        {session.role === "EMPLOYEE" && <MenuItem panelIcons={isAdmin} label="My Details" icon="☷" active={section === "profile"} onClick={() => goto("profile")} />}
        {showSchemes && <MenuItem panelIcons={isAdmin} label="Scheme & Incentives" icon="₹" active={section === "schemes"} onClick={() => goto("schemes")} />}
        <MenuItem panelIcons={isAdmin} label="Change Password" icon="🔒" active={section === "changePassword"} onClick={() => goto("changePassword")} />
        <MenuItem panelIcons={isAdmin} label="Logout" icon="ↄ" active={false} onClick={logout} />
      </nav>
    </aside>
    {menuOpen && <div className="backdrop" onClick={() => setMenuOpen(false)} />}

    <main className="main">
      <div className={`app-topbar print-exclude${isHr ? ` ${hrHeader.topbar}` : ""}${isHr && section !== "dashboard" ? " hr-no-global-search" : ""}`}>
        <div className="topbar-title"><span>Motisons Employee System</span><b>{sectionTitles[section]}</b></div>
        {session.role !== "EMPLOYEE" && (!isHr || section === "dashboard") && <div className="global-search-wrap">
          <span className="global-search-icon">{isAdmin ? <DashboardIcon name="search" /> : "⌕"}</span>
          <input aria-label="Global employee search" placeholder="Search Employee ID, name, mobile..." value={globalSearch} onFocus={() => setGlobalSearchOpen(true)} onChange={e => { setGlobalSearch(e.target.value); setGlobalSearchOpen(true); }} />
          {globalSearch && <button className="global-search-clear" type="button" onClick={() => { setGlobalSearch(""); setGlobalSearchOpen(false); }}>×</button>}
          {globalSearchOpen && globalSearch.trim() && <div className="global-search-results">
            {globalMatches.length ? globalMatches.map(u => <button key={u.id} type="button" onMouseDown={e => e.preventDefault()} onClick={() => { openProfile(u); setGlobalSearch(""); setGlobalSearchOpen(false); }}>{avatar(u)}<span><b><Highlight text={u.name} term={globalSearch} /></b><small>ID: <Highlight text={u.employeeCode || "-"} term={globalSearch} /> · {u.designation || "-"} · <Highlight text={u.mobile} term={globalSearch} /></small></span></button>) : <div className="global-search-empty">No employee found</div>}
          </div>}
        </div>}
        {isAdmin && <button className="desktop-admin-tools" type="button" onClick={() => setMenuOpen(value => !value)}><span>{isAdmin ? <DashboardIcon name="menu" /> : "☰"}</span><b>Tools</b></button>}
        {isHr && <div className={hrHeader.actions}>
          {showHelpTickets && <button className={`${hrHeader.action}${section === "helpTickets" ? ` ${hrHeader.active}` : ""}`} type="button" onClick={() => goto("helpTickets")}><span><DashboardIcon name="help" /></span><b>Help Tickets</b></button>}
          {showLeaveRequests && <button className={`${hrHeader.action}${section === "leaveRequests" ? ` ${hrHeader.active}` : ""}`} type="button" onClick={() => goto("leaveRequests")}><span><DashboardIcon name="leaf" /></span><b>Leave Requests</b></button>}
          <button data-no-translate className={`${hrHeader.action}${section === "recruitment" ? ` ${hrHeader.active}` : ""}`} type="button" onClick={() => goto("recruitment")}><span><DashboardIcon name="team" /></span><b className={recruitmentStyles.headerTitle}>Recruitment &amp; Interviews</b><b className={recruitmentStyles.shortTitle}>Recruitment</b></button>
          {showEmployees && <button className={`${hrHeader.action}${section === "employees" ? ` ${hrHeader.active}` : ""}`} type="button" onClick={() => goto("employees")}><span><DashboardIcon name="team" /></span><b>Employees Details</b></button>}
        </div>}
        {isHr && <button data-no-translate className={recruitmentStyles.mobileShortcut} type="button" onClick={() => goto("recruitment")}><DashboardIcon name="team" />Recruitment</button>}
        <button className={`official-duty-top-action${section === "officialDuty" ? " active" : ""}`} type="button" onClick={() => goto("officialDuty")}><span>{isAdmin ? <DashboardIcon name="duty" /> : "⌖"}</span><b>Official Duty</b></button>
        {showNotifications && <NotificationBell onOpen={() => goto("notifications")} />}
      </div>
      {notice && <div className="msg warn" onClick={() => setNotice("")}>{notice}</div>}
      {section === "dashboard" && showDashboard && <section>
        <div className="dashboard-hero"><div><h1>{isHr ? "HR Dashboard" : "Admin Dashboard"}</h1></div></div>
        {isSuperAdmin && <div className="panel" style={{ marginBottom: 16 }}>
          <h2 style={{ marginTop: 0 }}>Employee Visibility Control</h2>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className={employeeFeatures.profileLeavesVisible ? "primary" : "light"} type="button" onClick={() => updateEmployeeFeature("profileLeavesVisible", !employeeFeatures.profileLeavesVisible)}>
              Employee Leaves: {employeeFeatures.profileLeavesVisible ? "ON" : "OFF"}
            </button>
            <button className={employeeFeatures.employeeChatVisible ? "primary" : "light"} type="button" onClick={() => updateEmployeeFeature("employeeChatVisible", !employeeFeatures.employeeChatVisible)}>
              Employee Chat: {employeeFeatures.employeeChatVisible ? "ON" : "OFF"}
            </button>
          </div>
        </div>}
        <div className="cards dashboard-cards">{cards.map(c => <button className={dashboardFilter === c[0] || (dashboardFilter === "All Employees" && c[0] === "Total Employees") ? "stat stat-button active" : "stat stat-button"} key={c[0]} onClick={() => setDashboardFilter(c[0] === "Total Employees" ? "All Employees" : String(c[0]))}><span>{c[0]}</span><b>{c[1]}</b></button>)}</div>
        {isHr && <button className="hr-mobile-filter-toggle light" type="button" onClick={() => setHrMobileFiltersOpen(open => !open)}><span>⌕</span>{hrMobileFiltersOpen ? "Hide Filters" : "Search & Filters"}<b>{dashboardRows.length}</b></button>}
        <div className={`panel dashboard-filter-panel${isHr && hrMobileFiltersOpen ? " mobile-open" : ""}`}><div className="filters dashboard-quick">
          <input placeholder="Search Employee ID, name or mobile" value={dashboardQuick.q} onChange={e => setDashboardQuick({ ...dashboardQuick, q: e.target.value })} />
          <select value={dashboardQuick.status} onChange={e => setDashboardQuick({ ...dashboardQuick, status: e.target.value })}><option>All</option><option>ACTIVE</option><option>INACTIVE</option></select>
          <select value={dashboardQuick.designation} onChange={e => setDashboardQuick({ ...dashboardQuick, designation: e.target.value })}><option>All</option>{designations.map(d => <option key={d}>{d}</option>)}</select>
          <select value={dashboardQuick.department} onChange={e => setDashboardQuick({ ...dashboardQuick, department: e.target.value })}><option>All</option>{departments.map(d => <option key={d}>{d}</option>)}</select>
        </div></div>
        <EmployeeTable title={dashboardFilter} employees={dashboardRows} clickable={false} onProfile={openProfile} onEdit={openEmployeeEdit} onReload={() => loadEmployees()} admin={false} showActions={false} searchTerm={dashboardQuick.q} loading={employeesLoading} canExport={canExportData} />
      </section>}
      {section === "employees" && showEmployees && <section className="panel employees-section"><h1>Employees Details</h1><EmployeeTable title="" employees={filtered} allEmployees={employeeRows} clickable onProfile={openProfile} onEdit={openEmployeeEdit} onReload={loadEmployees} admin={isAdmin} showActions bulkActions searchTerm={filters.q} canEdit={canEditEmployee} canDelete={canDeleteEmployee} canExport={canExportData} loading={employeesLoading} page={employeeListPage} onPageChange={setEmployeeListPage} topControls={<div className="employee-list-filters employee-report-filters">
        <input placeholder="Employee ID, name or mobile" value={filters.q} onChange={e => setFilters({ ...filters, q: e.target.value })} />
        <select aria-label="Status filter" value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })}><option value="All">All Status</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></select>
        <select aria-label="Designation filter" value={filters.designation} onChange={e => setFilters({ ...filters, designation: e.target.value })}><option value="All">All Designations</option>{designations.map(d => <option key={d}>{d}</option>)}</select>
        <select aria-label="Department filter" value={filters.department} onChange={e => setFilters({ ...filters, department: e.target.value })}><option value="All">All Departments</option>{departments.map(d => <option key={d}>{d}</option>)}</select>
        <select aria-label="Branch filter" value={filters.branch} onChange={e => setFilters({ ...filters, branch: e.target.value })}><option value="All">All Branches</option>{branches.map(b => <option key={b}>{b}</option>)}</select>
      </div>} /></section>}
      {section === "add" && isAdmin && showAddUpload && (canAddEmployee || canUploadLeaves) && <AddUploadCenter canAddEmployee={canAddEmployee} canUploadLeaves={canUploadLeaves} onEmployeeSaved={() => { loadEmployees(); setSection("employees"); }} />}
      {section === "recruitment" && isAdmin && <RecruitmentDashboard draftOwner={session.id} canDelete={session.role === "ADMIN"} employees={employees} onEmployeeSaved={() => { void loadEmployees(); }} renderEmployeeForm={canAddEmployee ? (initial, onSaved) => <EmployeeForm initialValues={initial} onSaved={onSaved} /> : undefined} />}
      {section === "leaveRequests" && showLeaveRequests && <LeaveRequests session={session} canReview={canReviewLeaveRequests} />}
      {section === "officialDuty" && <OfficialDutyPanel session={session} />}
{section === "helpTickets" && showHelpTickets && (
  <HelpTickets
    session={session}
    canManage={canManageHelpTickets}
  />
)}

{section === "reporting" && showReporting && (
  <ReportingPanel
    session={session}
    employees={activeEmployeeRows}
    canManage={canManageReports}
    onReportingChanged={value =>
      setEmployeeReportingEnabled(value)
    }
  />
)}
{section === "floorTeam" && isFloorManager && (
  <FloorTeamPanel session={session} />
)}


      {section === "reminder" && isAdmin && showReminder && <Reminder employees={activeEmployeeRows} canCreateMessage={canCreateNotifications} />}
      {section === "notifications" && showNotifications && <Notifications session={session} employees={activeEmployeeRows} onNavigate={goto} />}
      {section === "chat" && showChat && <Chat session={session} />}
      {section === "reset" && isAdmin && showResetPassword && canResetPassword && <ResetPassword employees={activeEmployeeRows} />}
      {section === "loginHistory" && isAdmin && showLoginExport && (canViewLoginHistory || canExportData) && <LoginExportCenter canViewLoginHistory={canViewLoginHistory} canExportData={canExportData} />}
      {section === "permissions" && isSuperAdmin && <PermissionsPanel session={session} />}
      {section === "assetHandover" && showAssetHandover && <AssetHandover employees={employeeRows} />}
      {section === "dailyQuiz" && session.role === "ADMIN" && <AdminDailyJewelleryQuiz />}
      {section === "dailyQuiz" && (session.role === "EMPLOYEE" || session.role === "HR") && <DailyJewelleryQuiz standalone onDone={quizReturnHome} />}
      {section === "profile" && session.role === "EMPLOYEE" && <DailyJewelleryQuiz onDone={quizReturnHome} />}
      {section === "dashboard" && session.role === "HR" && <DailyJewelleryQuiz onDone={quizReturnHome} />}
      {section === "incentiveReports" && session.role === "ADMIN" && <AdminIncentiveReports />}
      {section === "recycle" && isAdmin && showRecycleBin && canManageRecycleBin && <RecycleBin />}
      {section === "profile" && session.role === "EMPLOYEE" && <MyProfile user={employeeRows.find(employee => employee.id === session.id) || employeeRows.find(employee => employee.mobile === session.mobile) || session} leaves={profileLeaves} loading={profileLoading} loadLeaves={loadProfileLeaves} showProfileLeaveData={employeeFeatures.profileLeavesVisible} />}
      {section === "schemes" && showSchemes && <SchemeIncentives onAccessRevoked={() => { setSchemeVisibleEmployeeId(""); goto("profile"); }} />}
      {section === "changePassword" && <PasswordChangePanel session={session} onChanged={setSession} />}
    </main>
    {/* Employee-only Magic Navigation: keep existing nav sizing, order and click handlers. */}
    <style>{`@media (max-width:900px) {
      .employee-shell .mobile-bottom-nav {
        overflow:visible!important;
        background:#fff!important;
        border-radius:24px!important;
      }
      .employee-shell .mobile-bottom-nav .mobile-nav-item {
        position:relative!important;
        overflow:visible!important;
      }
      .employee-shell .mobile-bottom-nav .mobile-nav-item.active {
        background:transparent!important;
        color:#075f9e!important;
      }
      .employee-shell .mobile-bottom-nav .mobile-nav-item.active > span {
        position:absolute!important;
        top:-15px!important;
        left:50%!important;
        transform:translateX(-50%)!important;
        height:46px!important;
        width:46px!important;
        display:flex!important;
        align-items:center!important;
        justify-content:center!important;
        color:#fff!important;
        background:#0b6fb8!important;
        border-radius:50%!important;
        font-size:23px!important;
        line-height:1!important;
        z-index:3!important;
        box-shadow:0 5px 14px rgba(11,111,184,.35)!important;
        transition:background-color .22s ease,box-shadow .22s ease!important;
      }
      .employee-shell .mobile-bottom-nav .mobile-nav-item.active > b {
        position:absolute!important;
        bottom:3px!important;
        left:0!important;
        right:0!important;
        text-align:center!important;
        color:#075f9e!important;
      }
    }`}</style>
    <nav className="mobile-bottom-nav print-exclude" aria-label="Mobile navigation">
      {isAdmin ? <>
        {showDashboard && <MobileNavItem panelIcons={isAdmin} label="Home" icon="▣" active={section === "dashboard"} onClick={() => goto("dashboard")} />}
        {showEmployees && <MobileNavItem panelIcons={isAdmin} label="Team" icon="☷" active={section === "employees"} onClick={() => goto("employees")} />}
      </> : <MobileNavItem panelIcons={isAdmin} label="Profile" icon="◎" active={section === "profile"} onClick={() => goto("profile")} />}
      {showLeaveRequests && <MobileNavItem panelIcons={isAdmin} label="Leave" icon="✓" active={section === "leaveRequests"} onClick={() => goto("leaveRequests")} />}

{showHelpTickets && (
  <MobileNavItem panelIcons={isAdmin}
    label="Help"
    icon="?"
    active={section === "helpTickets"}
    onClick={() => goto("helpTickets")}
  />
)}

{isFloorManager && (
  <MobileNavItem panelIcons={isAdmin}
    label="Team"
    icon="☷"
    active={section === "floorTeam"}
    onClick={() => goto("floorTeam")}
  />
)}

{!isAdmin &&
  showReporting && (
    <MobileNavItem panelIcons={isAdmin}
      label="Reporting"
      icon="▤"
      active={
        section === "reporting"
      }
      onClick={() =>
        goto("reporting")
      }
    />
  )}

      {!isAdmin && showChat && <MobileNavItem panelIcons={isAdmin} label="Chat" icon="✉" active={section === "chat"} onClick={() => goto("chat")} />}
      {isAdmin ? <MobileNavItem panelIcons={isAdmin} label="Tools" icon="☰" active={menuOpen} onClick={() => setMenuOpen(true)} /> : showSchemes ? <MobileNavItem panelIcons={isAdmin} label="Schemes" icon="₹" active={section === "schemes"} onClick={() => goto("schemes")} /> : <MobileNavItem panelIcons={isAdmin} label="Logout" icon="↪" active={false} onClick={logout} />}
    </nav>
    {editUser && <EditEmployeeModal user={editUser} onClose={() => setEditUser(null)} onSaved={finishEmployeeEdit} />}
    {profileUser && section !== "profile" && (
  <ProfileModal
    user={profileUser}
    session={session}
    leaves={profileLeaves}
    loading={profileLoading}
    onClose={() => setProfileUser(null)}
    employees={employeeRows}
    onSwitch={openProfile}
    canDeleteBranchHistory={isSuperAdmin}
    onBranchHistoryDeleted={() =>
      loadProfileLeaves(profileUser)
    }
    showProfileLeaveData={employeeFeatures.profileLeavesVisible}
    canViewAssets={showAssetHandover}
  />
)}
    {profilePhotoPreview && (
      <div
        className="profile-photo-preview-overlay"
        role="dialog"
        aria-modal="true"
        aria-label={`${profilePhotoPreview.name} profile photo`}
        onClick={() => setProfilePhotoPreview(null)}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 12000,
          background: "rgba(7, 27, 43, 0.72)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 18,
          overflow: "hidden"
        }}
      >
        <div
          className="profile-photo-preview-dialog"
          onClick={event => event.stopPropagation()}
          style={{
            position: "relative",
            width: "min(92vw, 720px)",
            maxHeight: "88vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#fff",
            borderRadius: 20,
            padding: 14,
            boxShadow: "0 24px 70px rgba(0,0,0,.35)",
            overflow: "hidden"
          }}
        >
          <button
            className="profile-photo-preview-close"
            type="button"
            aria-label="Close profile photo"
            onClick={() => setProfilePhotoPreview(null)}
            style={{
              position: "absolute",
              top: 10,
              right: 10,
              zIndex: 2,
              width: 40,
              height: 40,
              borderRadius: 12,
              border: "1px solid #ffd0d0",
              background: "#fff1f1",
              color: "#d92d2d",
              fontSize: 24,
              fontWeight: 900,
              cursor: "pointer"
            }}
          >×</button>
          <img
            src={profilePhotoPreview.src}
            alt={`${profilePhotoPreview.name} profile`}
            style={{
              display: "block",
              maxWidth: "100%",
              maxHeight: "calc(88vh - 28px)",
              width: "auto",
              height: "auto",
              objectFit: "contain",
              borderRadius: 14
            }}
          />
        </div>
      </div>
    )}
    <ToastHost />
    <ConfirmHost />
    <PushNotificationSetup employeeId={session.id} />
    {isOffline && <OfflineNotice onRetry={retryConnection} />}
  </div>;
}

function OfflineNotice({ onRetry }: { onRetry: () => void | Promise<void> }) {
  return <div className="offline-overlay" role="alertdialog" aria-modal="true" aria-label="No internet connection">
    <div className="offline-card">
      <div className="offline-icon">!</div>
      <h2>No Internet Connection</h2>
      <p>Please connect mobile data or Wi-Fi to continue using the Employee System.</p>
      <button className="primary" type="button" onClick={onRetry}>Retry Connection</button>
    </div>
  </div>;
}

function MenuItem(p: { label: string; icon: React.ReactNode; active: boolean; onClick: () => void; panelIcons?: boolean; mobileBottomDuplicate?: boolean }) {
  return <button className={`${p.active ? "menu active" : "menu"}${p.mobileBottomDuplicate ? " mobile-bottom-duplicate" : ""}`} title={p.label} onClick={p.onClick}><span className="menu-icon">{navigationIcon(p.label, false, p.panelIcons) ? <DashboardIcon name={navigationIcon(p.label, false, p.panelIcons)!} /> : p.icon}</span><b className="menu-label">{p.label}</b><i className="menu-active-dot" /></button>;
}

function MobileNavItem(p: { label: string; icon: string; active: boolean; onClick: () => void; panelIcons?: boolean }) {
  return <button type="button" className={p.active ? "mobile-nav-item active" : "mobile-nav-item"} onClick={p.onClick}><span>{navigationIcon(p.label, true, p.panelIcons) ? <DashboardIcon name={navigationIcon(p.label, true, p.panelIcons)!} /> : p.icon}</span><b>{p.label}</b></button>;
}

function Highlight({ text, term }: { text?: any; term?: string }) {
  const value = String(text ?? "");
  const q = String(term || "").trim();
  if (!q) return <>{value}</>;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = value.split(new RegExp(`(${escaped})`, "ig"));
  return <>{parts.map((part, index) => part.toLowerCase() === q.toLowerCase() ? <mark className="search-highlight" key={index}>{part}</mark> : <React.Fragment key={index}>{part}</React.Fragment>)}</>;
}

function EmployeeTable({ title, employees, allEmployees, clickable, onProfile, onEdit, onReload, admin, showActions = true, bulkActions = false, searchTerm = "", canEdit = true, canDelete = true, canExport = true, loading = false, page: controlledPage, onPageChange, topControls }: { title: string; employees: User[]; allEmployees?: User[]; clickable: boolean; onProfile: (u: User) => void; onEdit?: (u: User) => void; onReload: () => void; admin: boolean; showActions?: boolean; bulkActions?: boolean; searchTerm?: string; canEdit?: boolean; canDelete?: boolean; canExport?: boolean; loading?: boolean; page?: number; onPageChange?: (page: number) => void; topControls?: React.ReactNode }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [showSelected, setShowSelected] = useState(false);
  const [bulkMsg, setBulkMsg] = useState("");
  const [bulkAction, setBulkAction] = useState("");
  const [bulkUploadBusy, setBulkUploadBusy] = useState(false);
  const bulkUpdateFileRef = useRef<HTMLInputElement>(null);
  const [keyboardRowId, setKeyboardRowId] = useState("");
  const employeeRowRefs = useRef<Record<string, HTMLTableRowElement | null>>({});
  const [localPage, setLocalPage] = useState(1);
  const page = controlledPage ?? localPage;
  const setPage = (next: number | ((current: number) => number)) => {
    const value = typeof next === "function" ? next(page) : next;
    if (onPageChange) onPageChange(value);
    else setLocalPage(value);
  };
  const [pageSize, setPageSize] = useState(25);
  const [showColumnMenu, setShowColumnMenu] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>({
    employeeCode: true,
    photo: true,
    name: true,
    mobile: true,
    dob: true,
    designation: true,
    department: true,
    branch: true,
    doj: true,
    role: true,
    status: true
  });

  const columnLabels: Record<string, string> = {
    employeeCode: "Employee ID",
    photo: "Photo",
    name: "Name",
    mobile: "Mobile",
    dob: "DOB",
    designation: "Designation",
    department: "Department",
    branch: "Branch",
    doj: "DOJ",
    role: "Role",
    status: "Status"
  };

  useEffect(() => {
    if (window.matchMedia("(max-width: 900px)").matches) setPageSize(10);
  }, []);

  const selectionSource = allEmployees || employees;
  const displayedEmployees = showSelected ? selectionSource.filter(employee => selected.includes(employee.id)) : employees;
  const totalPages = Math.max(1, Math.ceil(displayedEmployees.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const pageRows = displayedEmployees.slice(startIndex, startIndex + pageSize);

  useEffect(() => {
    const availableIds = new Set(selectionSource.map(e => e.id));
    setSelected(current => current.filter(id => availableIds.has(id)));
  }, [allEmployees]);

  useEffect(() => {
    if (showSelected && selected.length === 0) {
      setShowSelected(false);
      setPage(1);
    }
  }, [showSelected, selected.length]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  useEffect(() => {
    if (keyboardRowId && !pageRows.some(employee => employee.id === keyboardRowId)) setKeyboardRowId("");
  }, [keyboardRowId, pageRows]);

  async function del(id: string) {
    if (!(await requestConfirm("Move employee to Recycle Bin", "This employee will be moved to Recycle Bin and can be restored within 30 days.", "Move to Recycle Bin"))) return;
    await api(`/api/employees/${id}`, { method: "DELETE" });
    showToast("Employee moved to Recycle Bin.", "success");
    onReload();
  }

  function toggleAll() {
    const ids = pageRows.map(e => e.id);
    const allSelected = ids.length > 0 && ids.every(id => selected.includes(id));
    setSelected(allSelected ? selected.filter(id => !ids.includes(id)) : Array.from(new Set([...selected, ...ids])));
  }

  function focusEmployeeRow(employeeId: string) {
    setKeyboardRowId(employeeId);
    requestAnimationFrame(() => {
      const row = employeeRowRefs.current[employeeId];
      row?.focus({ preventScroll: true });
      row?.scrollIntoView({ block: "nearest", behavior: "auto" });
    });
  }

  function handleEmployeeRowKeyDown(event: React.KeyboardEvent<HTMLTableRowElement>, employeeId: string) {
    if (!bulkActions || !admin || (event.target as HTMLElement).closest("input,button,a,select,textarea,label")) return;
    const index = pageRows.findIndex(employee => employee.id === employeeId);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const nextIndex = event.key === "ArrowDown" ? Math.min(pageRows.length - 1, index + 1) : Math.max(0, index - 1);
      if (nextIndex !== index) focusEmployeeRow(pageRows[nextIndex].id);
      return;
    }
    if (event.key === " " || event.code === "Space") {
      event.preventDefault();
      setSelected(current => current.includes(employeeId) ? current.filter(id => id !== employeeId) : [...current, employeeId]);
    }
  }

  type BulkAction = "ACTIVATE" | "DEACTIVATE" | "CHANGE_DEPARTMENT" | "CHANGE_DESIGNATION" | "CHANGE_DOJ" | "CHANGE_BRANCH" | "CHANGE_EXIT_DATE" | "DELETE";

  async function runBulk(action: BulkAction, value = "") {
    if (!selected.length) {
      setBulkMsg("Select at least one employee.");
      return false;
    }
    const cleanValue = value.trim();
    if (action === "CHANGE_DEPARTMENT" && !cleanValue) { setBulkMsg("Department is required."); return false; }
    if (action === "CHANGE_DESIGNATION" && !cleanValue) { setBulkMsg("Designation is required."); return false; }
    if (action === "CHANGE_BRANCH" && !["MT", "JB", "VN"].includes(cleanValue)) { setBulkMsg("Choose MT, JB or VN branch."); return false; }
    if ((action === "CHANGE_DOJ" || action === "CHANGE_EXIT_DATE") && !cleanValue) { setBulkMsg("Date is required."); return false; }
    if (action === "DELETE" && !(await requestConfirm("Move selected employees to Recycle Bin", `Move ${selected.length} selected employee(s) to Recycle Bin? They can be restored within 30 days.`, "Move Selected"))) return false;
    try {
      const data = await api("/api/employees/bulk", {
        method: "POST",
        body: JSON.stringify({
          action,
          ids: selected,
          department: action === "CHANGE_DEPARTMENT" ? cleanValue : "",
          designation: action === "CHANGE_DESIGNATION" ? cleanValue : "",
          branch: action === "CHANGE_BRANCH" ? cleanValue : "",
          doj: action === "CHANGE_DOJ" ? cleanValue : "",
          exitDate: action === "CHANGE_EXIT_DATE" ? cleanValue : ""
        })
      });
      const successMessage = `${data.affected} employee(s) updated.${data.skipped ? ` ${data.skipped} skipped.` : ""}`;
      setBulkMsg(successMessage);
      showToast(successMessage, "success");
      setSelected([]);
      onReload();
      return true;
    } catch (e: any) {
      setBulkMsg(e.message);
      return false;
    }
  }

  async function handleBulkActionChange(action: string) {
    setBulkMsg("");
    if (!action) return setBulkAction("");
    if (action === "EXPORT_SELECTED") {
      setBulkAction("");
      await exportSelected();
      return;
    }
    if (["ACTIVATE", "DEACTIVATE", "DELETE"].includes(action)) {
      setBulkAction("");
      await runBulk(action as BulkAction);
      return;
    }
    setBulkAction(action);
  }

  async function exportBulkUpdateTemplate() {
    if (!selected.length) return setBulkMsg("Select at least one employee.");
    try {
      const params = new URLSearchParams({ action: bulkAction, ids: selected.join(",") });
      const res = await fetch(`/api/employees/bulk-update?${params}`);
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        throw new Error(json?.error || "Excel template export failed.");
      }
      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") || "";
      const fileName = disposition.match(/filename="?([^";]+)"?/i)?.[1] || "bulk-employee-update.xlsx";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setBulkMsg("Excel template exported. Fill required values and upload the same file.");
      showToast("Bulk update Excel template exported.", "success");
    } catch (e: any) {
      setBulkMsg(e.message);
    }
  }

  async function uploadBulkUpdateTemplate(file?: File) {
    if (!file) return;
    if (!selected.length) return setBulkMsg("Select the employees included in this Excel first.");
    setBulkUploadBusy(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("action", bulkAction);
      form.append("ids", JSON.stringify(selected));
      const data = await api("/api/employees/bulk-update", { method: "POST", body: form });
      const message = `${data.updated} employee(s) updated.${data.blank ? ` ${data.blank} blank row(s) ignored.` : ""}${data.skipped ? ` ${data.skipped} row(s) skipped.` : ""}${data.errors?.length ? ` First issue: ${data.errors[0]}` : ""}`;
      setBulkMsg(message);
      showToast(message, "success");
      setSelected([]);
      setBulkAction("");
      await onReload();
    } catch (e: any) {
      setBulkMsg(e.message);
    } finally {
      setBulkUploadBusy(false);
      if (bulkUpdateFileRef.current) bulkUpdateFileRef.current.value = "";
    }
  }

  async function exportSelected() {
    if (!selected.length) return setBulkMsg("Select at least one employee.");
    try {
      const res = await fetch(`/api/employees/bulk?ids=${encodeURIComponent(selected.join(","))}`);
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        throw new Error(json?.error || "Export failed.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `selected-employees-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setBulkMsg(`${selected.length} selected employee(s) exported.`);
      showToast(`${selected.length} selected employee(s) exported.`, "success");
    } catch (e: any) {
      setBulkMsg(e.message);
    }
  }

  async function exportCurrentView() {
    const keys = Object.keys(columnLabels).filter(key => visibleColumns[key] && key !== "photo");
    const ExcelJS = await import("exceljs");
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Employees");
    worksheet.addRow(["S.No", ...keys.map(key => columnLabels[key])]);
    displayedEmployees.forEach((employee, index) => {
      worksheet.addRow([index + 1, ...keys.map(key => (employee as any)[key] ?? "")]);
    });
    worksheet.getRow(1).font = { bold: true };
    worksheet.columns.forEach(column => { column.width = 18; });
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer as any], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `employees-current-view-${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Filtered employee report exported to Excel.", "success");
  }

  const allSelected = pageRows.length > 0 && pageRows.every(e => selected.includes(e.id));

  return <div className="panel table-panel compact-table employee-data-table">{title && <h2>{title}</h2>}
    <div className={topControls ? "employee-list-header" : "employee-list-header tools-only"}>
      {topControls}
      <div className="employee-table-tools">
      <div className="column-picker">
        <button className="light" type="button" onClick={() => setShowColumnMenu(value => !value)}>Columns</button>
        {showColumnMenu && <div className="column-menu">{Object.entries(columnLabels).map(([key, label]) => <label key={key}><input type="checkbox" checked={visibleColumns[key]} onChange={event => setVisibleColumns({ ...visibleColumns, [key]: event.target.checked })} /> {label}</label>)}</div>}
      </div>
      {canExport && <button className="light" type="button" onClick={exportCurrentView}>Export Excel</button>}
      <label className="page-size-control">Rows <select value={pageSize} onChange={event => { setPageSize(Number(event.target.value)); setPage(1); }}><option value={10}>10</option><option value={25}>25</option><option value={50}>50</option><option value={100}>100</option></select></label>
      </div>
    </div>
    {bulkActions && admin && <div className="bulk-employee-bar">
      <b>{selected.length} selected</b>
      {selected.length > 0 && <button className="light" type="button" onClick={() => { setShowSelected(value => !value); setPage(1); }}>{showSelected ? "Show All" : `Show Selected (${selected.length})`}</button>}
      <select className="bulk-action-select" aria-label="Bulk actions" value={bulkAction} onChange={event => handleBulkActionChange(event.target.value)}>
        <option value="">Bulk Actions</option>
        {canEdit && <option value="ACTIVATE">Activate</option>}
        {canEdit && <option value="DEACTIVATE">Deactivate</option>}
        {canEdit && <option value="CHANGE_EMPLOYEE_CODE">Change Employee ID</option>}
        {canEdit && <option value="CHANGE_DEPARTMENT">Change Department</option>}
        {canEdit && <option value="CHANGE_DESIGNATION">Change Designation</option>}
        {canEdit && <option value="CHANGE_DOJ">Change Joining Date</option>}
        {canEdit && <option value="CHANGE_BRANCH">Change Branch</option>}
        {canEdit && <option value="CHANGE_EXIT_DATE">Change Exit / Leave Date</option>}
        {canExport && <option value="EXPORT_SELECTED">Export Selected</option>}
        {canDelete && <option value="DELETE">Delete Selected</option>}
      </select>
      <BranchAvailability />
      {bulkAction && !["ACTIVATE", "DEACTIVATE", "DELETE", "EXPORT_SELECTED"].includes(bulkAction) && <div className="bulk-value-editor">
        <button className="light" type="button" onClick={exportBulkUpdateTemplate}>Export Excel</button>
        <button className="primary" type="button" disabled={bulkUploadBusy} onClick={() => bulkUpdateFileRef.current?.click()}>{bulkUploadBusy ? "Uploading..." : "Upload Excel"}</button>
        <input ref={bulkUpdateFileRef} className="bulk-update-file-input" type="file" accept=".xlsx" onChange={event => uploadBulkUpdateTemplate(event.target.files?.[0])} />
        <button className="light" type="button" onClick={() => setBulkAction("")}>Cancel</button>
      </div>}
    </div>}
    {bulkMsg && bulkActions && <div className="msg warn">{bulkMsg}</div>}
    <div className="table-wrap"><table><thead><tr>{bulkActions && admin && <th><input type="checkbox" aria-label="Select all employees on this page" checked={allSelected} onChange={toggleAll} /></th>}<th>S.No</th>{visibleColumns.employeeCode && <th>Employee ID</th>}{visibleColumns.photo && <th>Photo</th>}{visibleColumns.name && <th>Name</th>}{visibleColumns.mobile && <th>Mobile</th>}{visibleColumns.dob && <th>DOB</th>}{visibleColumns.designation && <th>Designation</th>}{visibleColumns.department && <th>Department</th>}{visibleColumns.branch && <th>Branch</th>}{visibleColumns.doj && <th>DOJ</th>}{visibleColumns.role && <th>Role</th>}{visibleColumns.status && <th>Status</th>}{showActions && <th>Action</th>}</tr></thead><tbody>
    {loading ? <tr><td colSpan={13}><FourDotsLoader label="Loading employees…" /></td></tr> : pageRows.length ? pageRows.map((e, index) => <tr
      ref={row => { employeeRowRefs.current[e.id] = row; }}
      className={`employee-row${selected.includes(e.id) ? " selected" : ""}${keyboardRowId === e.id ? " keyboard-focused" : ""}`}
      key={e.id}
      tabIndex={bulkActions && admin ? 0 : undefined}
      aria-selected={selected.includes(e.id)}
      title={bulkActions && admin ? "Click row to focus. Use Up/Down arrows to move and Spacebar to select." : undefined}
      onFocus={() => { if (bulkActions && admin) setKeyboardRowId(e.id); }}
      onClick={event => {
        if (!bulkActions || !admin || (event.target as HTMLElement).closest("input,button,a,select,textarea,label")) return;
        focusEmployeeRow(e.id);
      }}
      onKeyDown={event => handleEmployeeRowKeyDown(event, e.id)}
    >
      {bulkActions && admin && <td><input type="checkbox" aria-label={`Select ${e.name}`} checked={selected.includes(e.id)} onChange={event => setSelected(event.target.checked ? Array.from(new Set([...selected, e.id])) : selected.filter(id => id !== e.id))} /></td>}
      <td>{startIndex + index + 1}</td>
      {visibleColumns.employeeCode && <td><Highlight text={e.employeeCode || "-"} term={searchTerm} /></td>}
      {visibleColumns.photo && <td>{avatar(e)}</td>}
      {visibleColumns.name && <td>{clickable ? <button className="link" onClick={() => onProfile(e)}><Highlight text={e.name} term={searchTerm} /></button> : <Highlight text={e.name} term={searchTerm} />}</td>}
      {visibleColumns.mobile && <td><Highlight text={e.mobile} term={searchTerm} /></td>}
      {visibleColumns.dob && <td>{e.dob}</td>}
      {visibleColumns.designation && <td><Highlight text={e.designation} term={searchTerm} /></td>}
      {visibleColumns.department && <td><Highlight text={e.department} term={searchTerm} /></td>}
      {visibleColumns.branch && <td>{e.branch || "-"}</td>}
      {visibleColumns.doj && <td>{e.doj}</td>}
      {visibleColumns.role && <td><span className="pill">{e.role}</span></td>}
      {visibleColumns.status && <td><span className={e.status === "ACTIVE" ? "pill ok" : "pill danger"}>{e.status}</span></td>}
      {showActions && <td>{admin && e.role !== "ADMIN" && <div className="action-buttons">{canEdit && <button className="light" onClick={() => onEdit?.(e)}>Edit</button>}{canDelete && <button className="light" onClick={() => del(e.id)}>Delete</button>}</div>}</td>}
    </tr>) : <tr><td className="table-empty-cell" colSpan={13}><div className="empty-table-state"><span>⌕</span><b>No employee records found</b></div></td></tr>}
  </tbody></table></div>
  <div className="employee-mobile-list">
    {loading ? <FourDotsLoader label="Loading employees…" /> : pageRows.length ? pageRows.map(e => <div className={`${selected.includes(e.id) ? "employee-mobile-card selected" : "employee-mobile-card"}${bulkActions && admin ? " has-select" : ""}`} key={`mobile-${e.id}`}>
      {bulkActions && admin && <input className="employee-mobile-select" type="checkbox" aria-label={`Select ${e.name}`} checked={selected.includes(e.id)} onChange={event => setSelected(event.target.checked ? Array.from(new Set([...selected, e.id])) : selected.filter(id => id !== e.id))} />}
      {avatar(e)}
      <div className="employee-mobile-main"><b>{e.name}</b><span>ID: {e.employeeCode || "-"} · {e.designation || "-"}{e.department ? ` · ${e.department}` : ""}{e.branch ? ` · ${e.branch}` : ""}</span><small>{e.mobile || "-"}</small></div>
      <span className={e.status === "ACTIVE" ? "pill ok" : "pill danger"}>{e.status}</span>
      {(clickable || (showActions && admin && e.role !== "ADMIN")) && <div className="employee-mobile-actions">
        {clickable && <button className="light" onClick={() => onProfile(e)}>View</button>}
        {showActions && admin && e.role !== "ADMIN" && canEdit && <button className="light" onClick={() => onEdit?.(e)}>Edit</button>}
        {showActions && admin && e.role !== "ADMIN" && canDelete && <button className="light danger-action" onClick={() => del(e.id)}>Delete</button>}
      </div>}
    </div>) : <div className="empty-state">No employee records found</div>}
  </div>
  <div className="pagination-bar"><span>Showing {displayedEmployees.length ? startIndex + 1 : 0}-{Math.min(startIndex + pageRows.length, displayedEmployees.length)} of {displayedEmployees.length}</span><div><button className="light" disabled={safePage <= 1} onClick={() => setPage(1)}>First</button><button className="light" disabled={safePage <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>Prev</button><b>Page {safePage} / {totalPages}</b><button className="light" disabled={safePage >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>Next</button><button className="light" disabled={safePage >= totalPages} onClick={() => setPage(totalPages)}>Last</button></div></div>
  </div>;
}

function EditEmployeeModal({ user, onClose, onSaved }: { user: User; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const [form, setForm] = useState<any>({
    employeeCode: user.employeeCode || "",
    name: user.name || "",
    mobile: user.mobile || "",
    password: "",
    dob: toDateInputValue(user.dob),
    role: user.role || "EMPLOYEE",
    designation: user.designation || "",
    department: user.department || "",
    branch: user.branch || "",
floor: user.floor || "",
isFloorManager: Boolean(user.isFloorManager),
managerScope: user.managerScope || "",
    doj: toDateInputValue(user.doj),
    exitDate: toDateInputValue(user.exitDate),
    status: user.status || "ACTIVE"
  });
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState("");
  const [employmentHistory, setEmploymentHistory] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [rejoinOpen, setRejoinOpen] = useState(false);
  const [rejoinDate, setRejoinDate] = useState("");
  const [rejoinBusy, setRejoinBusy] = useState(false);

  async function loadEmploymentHistory() {
    setHistoryLoading(true);
    try {
      const data = await api(`/api/employees/${user.id}/employment-history`);
      setEmploymentHistory(data.history || []);
    } catch {
      setEmploymentHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  }

  useEffect(() => {
    const escClose = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", escClose);
    loadEmploymentHistory();
    return () => window.removeEventListener("keydown", escClose);
  }, [onClose, user.id]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg("Updating employee...");
    try {
      const payload = { ...form };
      if (!payload.password) delete payload.password;
      await api(`/api/employees/${user.id}`, { method: "PUT", body: JSON.stringify(payload) });
      if (file) {
        const fd = new FormData();
        fd.append("photo", file);
        await api(`/api/employees/${user.id}/photo`, { method: "POST", body: fd });
      }
      setMsg("Employee updated.");
      await onSaved();
    } catch (e: any) {
      setMsg(e.message);
    }
  }

  async function rejoinEmployee() {
    if (!rejoinDate) { setMsg("Select rejoining date."); return; }
    setRejoinBusy(true);
    setMsg("Rejoining employee...");
    try {
      const payload = { ...form, doj: rejoinDate, exitDate: "", status: "ACTIVE", rejoin: true };
      if (!payload.password) delete payload.password;
      await api(`/api/employees/${user.id}`, { method: "PUT", body: JSON.stringify(payload) });
      setForm({ ...form, doj: rejoinDate, exitDate: "", status: "ACTIVE" });
      setRejoinOpen(false);
      setRejoinDate("");
      setMsg("Employee rejoined. Previous employment record saved in history.");
      await loadEmploymentHistory();
      await onSaved();
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setRejoinBusy(false);
    }
  }

  const field = (k: string, label: string, type = "text") => <div><label>{label}</label><input type={type} value={form[k] || ""} onChange={e => setForm({ ...form, [k]: e.target.value })} /></div>;

  return <div className="modal" onMouseDown={onClose}>
    <div className="modal-box wide" onMouseDown={e => e.stopPropagation()}>
      <button className="close" type="button" onClick={onClose}>×</button>
      <div className="edit-head">{avatar(user, true)}<div><h1>Edit Employee</h1><p>{user.name}</p></div></div>
      <form className="employee-form edit-form" onSubmit={save}>
        <div><label>Employee ID (Unique Number)</label><input inputMode="numeric" pattern="[0-9]*" value={form.employeeCode || ""} onChange={e => setForm({ ...form, employeeCode: e.target.value.replace(/\D/g, "") })} /></div>
        {field("name", "Name")}
        {field("mobile", "Username / Mobile")}
        {field("password", "New Password (blank = no change)", "text")}
        {field("dob", "Date of Birth", "date")}
        <div><label>Role</label><select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}><option>EMPLOYEE</option><option>HR</option><option>ADMIN</option></select></div>
        {field("designation", "Designation")}
        {field("department", "Department")}
        <div><label>Branch</label><select value={form.branch} onChange={e => setForm({ ...form, branch: e.target.value })}><option value="">Select Branch</option><option value="MT">MT</option><option value="JB">JB</option><option value="VN">VN</option></select></div>
<div>
  <label>Floor</label>
  <select
    value={form.floor || ""}
    onChange={e =>
      setForm({
        ...form,
        floor: e.target.value
      })
    }
  >
    <option value="">Select Floor</option>
    <option value="Diamond">Diamond</option>
    <option value="Gold">Gold</option>
    <option value="Silver">Silver</option>
    <option value="Support / Non-Floor">
      Support / Non-Floor
    </option>
  </select>
</div>

<div>
  <label>Floor Manager</label>

  <select
    value={form.isFloorManager ? "YES" : "NO"}
    onChange={e => {
      const yes =
        e.target.value === "YES";

      setForm({
        ...form,
        isFloorManager: yes,
        managerScope: yes
          ? form.managerScope
          : ""
      });
    }}
  >
    <option value="NO">No</option>
    <option value="YES">Yes</option>
  </select>
</div>

{form.isFloorManager && (
  <div>
    <label>Manager Scope</label>

    <select
      value={form.managerScope || ""}
      onChange={e =>
        setForm({
          ...form,
          managerScope: e.target.value
        })
      }
    >
      <option value="">
        Select Manager Scope
      </option>

      <option value="FLOOR">
        Specific Floor
      </option>

      <option value="BRANCH">
        Whole Branch
      </option>

      <option value="DEPARTMENT">
        Department / Function
      </option>
    </select>
  </div>
)}


        {field("doj", "Date of Joining", "date")}
        <div><label>Exit / Leave Date</label><input type="date" value={form.exitDate || ""} onChange={e => setForm({ ...form, exitDate: e.target.value, status: e.target.value ? "INACTIVE" : form.status })} /></div>
        <div><label>Status</label><select value={form.status} disabled={Boolean(form.exitDate)} onChange={e => setForm({ ...form, status: e.target.value })}><option>ACTIVE</option><option>INACTIVE</option></select>{form.exitDate && <small>Exit/Leave Date automatically sets status to INACTIVE.</small>}</div>
        <div><label>Update Photo</label><input type="file" accept="image/*" onChange={e => setFile(e.target.files?.[0] || null)} /></div>
        <button className="primary">Update Employee</button>
        {user.status === "INACTIVE" && user.exitDate && <button className="light" type="button" onClick={() => setRejoinOpen(value => !value)}>{rejoinOpen ? "Cancel Rejoin" : "Rejoin Employee"}</button>}
        {rejoinOpen && <div className="bulk import-box">
          <div><label>Rejoining Date</label><input type="date" min={toDateInputValue(user.exitDate)} value={rejoinDate} onChange={e => setRejoinDate(e.target.value)} /></div>
          <button className="primary" type="button" disabled={rejoinBusy || !rejoinDate} onClick={rejoinEmployee}>{rejoinBusy ? "Rejoining..." : "Confirm Rejoin"}</button>
        </div>}
        {msg && <div className="msg warn">{msg}</div>}
      </form>
      <div className="panel" style={{ marginTop: 14 }}>
        <h2>Employment History</h2>
        {historyLoading ? <FourDotsLoader label="Loading history..." /> : employmentHistory.length ? <div className="table-wrap"><table><thead><tr><th>Cycle</th><th>Joining Date</th><th>Exit Date</th><th>Designation</th><th>Department</th><th>Branch</th></tr></thead><tbody>{employmentHistory.map(row => <tr key={row.id}><td>{row.cycle}{row.current ? " (Current)" : ""}</td><td>{row.joiningDate || "-"}</td><td>{row.current ? "Present" : (row.exitDate || "-")}</td><td>{row.designation || "-"}</td><td>{row.department || "-"}</td><td>{row.branch || "-"}</td></tr>)}</tbody></table></div> : <p>No previous employment cycle recorded.</p>}
      </div>
    </div>
  </div>;
}

function UploadFormatDownload({ type }: { type: "employees" | "leaves" }) {
  const isEmployees = type === "employees";
  const href = isEmployees ? "/templates/employee-upload-template.xlsx" : "/templates/leave-upload-template.xlsx";
  const fileName = isEmployees ? "employee-upload-template.xlsx" : "leave-upload-template.xlsx";
  return <div className="bulk import-box">
    <div>
      <b>Upload File Format</b>
    </div>
    <a className="light button-link" href={href} download={fileName}>Download Excel Format</a>
  </div>;
}

function AddUploadCenter({ canAddEmployee, canUploadLeaves, onEmployeeSaved }: { canAddEmployee: boolean; canUploadLeaves: boolean; onEmployeeSaved: () => void }) {
  const [tab, setTab] = useState<"employee" | "leaves">(canAddEmployee ? "employee" : "leaves");
  return <>
    <div className="panel combined-tool-tabs">
      {canAddEmployee && <button className={tab === "employee" ? "primary active" : "light"} type="button" onClick={() => setTab("employee")}>Add Employee</button>}
      {canUploadLeaves && <button className={tab === "leaves" ? "primary active" : "light"} type="button" onClick={() => setTab("leaves")}>Upload Leaves</button>}
    </div>
    {tab === "employee" && canAddEmployee ? <EmployeeForm onSaved={onEmployeeSaved} /> : canUploadLeaves ? <LeavesUpload /> : null}
  </>;
}

function EmployeeForm({ onSaved, initialValues }: { onSaved: (id?: string) => void; initialValues?: { name?: string; mobile?: string; dob?: string; designation?: string; department?: string; branch?: string; doj?: string; candidateId?: string; candidateVersion?: number; photoUrl?: string } }) {
  const [form, setForm] = useState<any>({
  role: "EMPLOYEE",
  status: "ACTIVE",
  password: "1234",
  branch: "",
  floor: "",
  isFloorManager: false,
managerScope: "",
  ...(initialValues || {})
});
  const [file, setFile] = useState<File | null>(null);
  const [bulk, setBulk] = useState<File | null>(null);
  const [preview, setPreview] = useState<any>(null);
  const [msg, setMsg] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg("Saving employee...");
    try {
      const data = await api(initialValues?.candidateId ? `/api/recruitment/candidates/${initialValues.candidateId}/employee` : "/api/employees", { method: "POST", body: JSON.stringify(initialValues ? { ...form, version: initialValues.candidateVersion, role: "EMPLOYEE" } : form) });
      if (file) {
        const fd = new FormData();
        fd.append("photo", file);
        await api(`/api/employees/${data.employee.id}/photo`, { method: "POST", body: fd });
      }
      setMsg("Employee saved.");
      onSaved(data.employee.id);
    } catch (e: any) { setMsg(e.message); }
  }

  async function previewBulk() {
    if (!bulk) return setMsg("Select employee Excel.");
    setMsg("Checking employee Excel...");
    const fd = new FormData();
    fd.append("file", bulk);
    try {
      const d = await api("/api/employees/import/preview", { method: "POST", body: fd });
      setPreview(d);
      setMsg("Preview ready. Check summary before upload.");
    } catch (e: any) { setMsg(e.message); }
  }

  async function uploadBulk() {
    if (!bulk) return setMsg("Select employee Excel.");
    setMsg("Uploading employees...");
    const fd = new FormData();
    fd.append("file", bulk);
    try {
      const d = await api("/api/employees/import", { method: "POST", body: fd });
      setMsg(`Added ${d.added}, Updated ${d.updated}, Skipped ${d.skipped}`);
      setPreview(null);
      onSaved();
    } catch (e: any) { setMsg(e.message); }
  }

  const field = (k: string, label: string, type = "text") => <div><label>{label}</label><input type={type} readOnly={Boolean(initialValues?.candidateId && k === "mobile")} value={form[k] || ""} onChange={e => setForm({ ...form, [k]: e.target.value })} /></div>;

  return <section className="panel"><h1>Add Employee</h1>
    {!initialValues && <><UploadFormatDownload type="employees" />
    <div className="bulk import-box">
      <input type="file" accept=".xlsx" onChange={e => { setBulk(e.target.files?.[0] || null); setPreview(null); }} />
      <button className="light" onClick={previewBulk}>Preview Excel</button>
      <button className="primary" onClick={uploadBulk} disabled={!preview}>Confirm Upload</button>
    </div>
    {preview && <ImportPreview title="Employee Import Preview" data={preview} />}</>}
    <form className="employee-form" onSubmit={save}>
      <div><label>Employee ID (Unique Number)</label><input inputMode="numeric" pattern="[0-9]*" value={form.employeeCode || ""} onChange={e => setForm({ ...form, employeeCode: e.target.value.replace(/\D/g, "") })} /></div>
      {field("name", "Name")}{field("mobile", "Username / Mobile")}{field("password", "Password")}{field("dob", "Date of Birth", "date")}
      <div><label>Role</label><select disabled={Boolean(initialValues)} value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}><option>EMPLOYEE</option><option>HR</option><option>ADMIN</option></select></div>
      {field("designation", "Designation")}{field("department", "Department")}
<div>
  <label>Branch</label>
  <select
    value={form.branch}
    onChange={e =>
      setForm({
        ...form,
        branch: e.target.value
      })
    }
  >
    <option value="">Select Branch</option>
    <option value="MT">MT</option>
    <option value="JB">JB</option>
    <option value="VN">VN</option>
  </select>
</div>

<div>
  <label>Floor</label>
  <select
    value={form.floor || ""}
    onChange={e =>
      setForm({
        ...form,
        floor: e.target.value
      })
    }
  >
    <option value="">Select Floor</option>
    <option value="Diamond">Diamond</option>
    <option value="Gold">Gold</option>
    <option value="Silver">Silver</option>
    <option value="Support / Non-Floor">
      Support / Non-Floor
    </option>
  </select>
</div>

<div>
  <label>Floor Manager</label>

  <select
    value={form.isFloorManager ? "YES" : "NO"}
    onChange={e => {
      const yes =
        e.target.value === "YES";

      setForm({
        ...form,
        isFloorManager: yes,
        managerScope: yes
          ? form.managerScope
          : ""
      });
    }}
  >
    <option value="NO">No</option>
    <option value="YES">Yes</option>
  </select>
</div>

{form.isFloorManager && (
  <div>
    <label>Manager Scope</label>

    <select
      value={form.managerScope || ""}
      onChange={e =>
        setForm({
          ...form,
          managerScope: e.target.value
        })
      }
    >
      <option value="">
        Select Manager Scope
      </option>

      <option value="FLOOR">
        Specific Floor
      </option>

      <option value="BRANCH">
        Whole Branch
      </option>

      <option value="DEPARTMENT">
        Department / Function
      </option>
    </select>
  </div>
)}

{field("doj", "Date of Joining", "date")}
      <div><label>Exit / Leave Date</label><input type="date" value={form.exitDate || ""} onChange={e => setForm({ ...form, exitDate: e.target.value, status: e.target.value ? "INACTIVE" : form.status })} /></div>
      <div><label>Status</label><select value={form.status} disabled={Boolean(form.exitDate)} onChange={e => setForm({ ...form, status: e.target.value })}><option>ACTIVE</option><option>INACTIVE</option></select>{form.exitDate && <small>Exit/Leave Date automatically sets status to INACTIVE.</small>}</div>
      {initialValues?.photoUrl && <img src={initialValues.photoUrl} alt="Candidate live photograph" style={{width:80,height:100,objectFit:"contain"}}/>}<div><label>Photo</label><input type="file" accept="image/*" onChange={e => setFile(e.target.files?.[0] || null)} /></div>
      <button className="primary">Save Employee</button>{msg && <div className="msg warn">{msg}</div>}
    </form>
  </section>;
}

function LeavesUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [history, setHistory] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [editing, setEditing] = useState<any | null>(null);
  const [editLeave, setEditLeave] = useState("");
  const [editReason, setEditReason] = useState("");
  const [manualEmployees, setManualEmployees] = useState<User[]>([]);
  const [manualEmployeeId, setManualEmployeeId] = useState("");
  const [manualMonth, setManualMonth] = useState("");
  const [manualLeave, setManualLeave] = useState("");
  const [manualReason, setManualReason] = useState("");

  function pickerToMonthYear(value: string) {
    if (!value) return "";
    const [year, month] = value.split("-");
    return month && year ? `${month}/${year}` : "";
  }

  async function loadHistory(nextSearch = search, nextMonth = monthFilter) {
    setHistoryLoading(true);
    try {
      const params = new URLSearchParams();
      if (nextSearch.trim()) params.set("search", nextSearch.trim());
      const monthYear = pickerToMonthYear(nextMonth);
      if (monthYear) params.set("monthYear", monthYear);
      const d = await api(`/api/leaves/history?${params.toString()}`);
      setHistory(d.records || []);
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setHistoryLoading(false);
    }
  }

  useEffect(() => {
    loadHistory("", "");
    api("/api/employees").then(d => setManualEmployees((d.employees || []).filter((e: User) => e.role !== "ADMIN"))).catch(() => null);
  }, []);

  async function addManualLeave() {
    if (!manualEmployeeId) return setMsg("Select employee.");
    if (!manualMonth) return setMsg("Select month.");
    const leave = Number(manualLeave);
    if (!Number.isFinite(leave) || leave < 0) return setMsg("Leave must be a valid number 0 or greater.");

    try {
      const d = await api("/api/leaves/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId: manualEmployeeId, monthYear: pickerToMonthYear(manualMonth), leave, reason: manualReason })
      });
      const successMessage = `${d.updated ? "Leave updated" : "Leave added"} for ${d.employeeName} (${d.monthYear}).`;
      setMsg(successMessage);
      showToast(successMessage, "success");
      setManualLeave("");
      setManualReason("");
      if (d.negativeBalance?.warning) showToast(`Warning: leave usage exceeds available balance by ${d.negativeBalance.excess}.`, "error");
      await loadHistory();
    } catch (e: any) { setMsg(e.message); }
  }

  async function previewExcel() {
    if (!file) return setMsg("Select leave Excel.");
    setMsg("Checking leave Excel...");
    const fd = new FormData();
    fd.append("file", file);
    try {
      const d = await api("/api/leaves/import/preview", { method: "POST", body: fd });
      setPreview(d);
      setMsg("Preview ready. Check summary before upload.");
    } catch (e: any) { setMsg(e.message); }
  }

  async function upload() {
    if (!file) return setMsg("Select leave Excel.");
    setMsg("Uploading leave Excel...");
    const fd = new FormData();
    fd.append("file", file);
    try {
      const d = await api("/api/leaves/import", { method: "POST", body: fd });
      const successMessage = `Upload complete — Total ${d.totalRows}, New ${d.added}, Updated ${d.updated}, Skipped ${d.skipped}, Duplicate rows ${d.duplicatesInFile}${d.missing?.length ? `, Mismatch: ${d.missing.join(", ")}` : ""}`;
      setMsg(successMessage);
      showToast(successMessage, "success");
      setPreview(null);
      setFile(null);
      await loadHistory();
    } catch (e: any) { setMsg(e.message); }
  }

  async function saveEdit() {
    if (!editing) return;
    const leave = Number(editLeave);
    if (!Number.isFinite(leave) || leave < 0) return setMsg("Leave must be a valid number 0 or greater.");
    try {
      const d = await api("/api/leaves/history", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: editing.id, leave, reason: editReason }) });
      setEditing(null);
      setEditLeave("");
      setEditReason("");
      if (d.negativeBalance?.warning) showToast(`Warning: leave usage exceeds available balance by ${d.negativeBalance.excess}.`, "error");
      const successMessage = `Leave updated for ${editing.employee.name} (${editing.monthYear}).`;
      setMsg(successMessage);
      showToast(successMessage, "success");
      await loadHistory();
    } catch (e: any) { setMsg(e.message); }
  }

  async function deleteOne(record: any) {
    if (!(await requestConfirm("Move leave to Recycle Bin", `Move ${record.employee.name}'s leave for ${record.monthYear} to Recycle Bin?`, "Move to Recycle Bin"))) return;
    try {
      const d = await api(`/api/leaves/history?id=${encodeURIComponent(record.id)}`, { method: "DELETE" });
      setMsg(`Moved ${d.deleted} leave record to Recycle Bin.`);
      showToast(`Moved ${d.deleted} leave record to Recycle Bin.`, "success");
      await loadHistory();
    } catch (e: any) { setMsg(e.message); }
  }

  async function deleteMonth() {
    const monthYear = pickerToMonthYear(monthFilter);
    if (!monthYear) return setMsg("First select a Month/Year filter.");
    if (!(await requestConfirm("Move month leaves to Recycle Bin", `Move ALL uploaded leaves for ${monthYear} to Recycle Bin?`, "Move Month"))) return;
    try {
      const d = await api(`/api/leaves/history?monthYear=${encodeURIComponent(monthYear)}`, { method: "DELETE" });
      setMsg(`Moved ${d.deleted} leave records for ${monthYear} to Recycle Bin.`);
      showToast(`Moved ${d.deleted} leave records for ${monthYear} to Recycle Bin.`, "success");
      await loadHistory();
    } catch (e: any) { setMsg(e.message); }
  }

  async function deleteAll() {
    const typed = window.prompt('This will move every uploaded leave record to Recycle Bin. Type DELETE ALL LEAVES to confirm.');
    if (typed !== "DELETE ALL LEAVES") {
      if (typed !== null) setMsg("Delete cancelled. Confirmation text did not match.");
      return;
    }
    try {
      const d = await api("/api/leaves/history?all=1", { method: "DELETE" });
      setMsg(`Moved all ${d.deleted} leave records to Recycle Bin.`);
      showToast(`Moved all ${d.deleted} leave records to Recycle Bin.`, "success");
      await loadHistory();
    } catch (e: any) { setMsg(e.message); }
  }

  return <section className="panel leave-management">
    <h1>Leave Management</h1>
    <UploadFormatDownload type="leaves" />
    <div className="bulk import-box">
      <input key={file ? file.name : "empty"} type="file" accept=".xlsx" onChange={e => { setFile(e.target.files?.[0] || null); setPreview(null); }} />
      <button className="light" onClick={previewExcel}>Preview Excel</button>
      <button className="primary" onClick={upload} disabled={!preview}>Confirm Upload</button>
    </div>
    {preview && <ImportPreview title="Leave Import Preview" data={preview} />}

    <div className="leave-history-head">
      <div>
        <h2>Manual Single Employee Leave</h2>
      </div>
    </div>
    <div className="leave-filters">
      <div><label>Employee</label><select value={manualEmployeeId} onChange={e => setManualEmployeeId(e.target.value)}><option value="">Select Employee</option>{manualEmployees.map(e => <option key={e.id} value={e.id}>{e.employeeCode ? `${e.employeeCode} - ` : ""}{e.name} - {e.mobile}</option>)}</select></div>
      <div><label>Month</label><input type="month" value={manualMonth} onChange={e => setManualMonth(e.target.value)} /></div>
      <div><label>Leave</label><input type="number" min="0" step="0.5" value={manualLeave} onChange={e => setManualLeave(e.target.value)} placeholder="0" /></div>
      <div><label>Reason / Remark</label><input value={manualReason} onChange={e => setManualReason(e.target.value)} placeholder="Optional reason / remark" /></div>
      <div className="leave-filter-action"><button className="primary" onClick={addManualLeave}>Add Leave</button></div>
    </div>

    {msg && <div className="msg warn">{msg}</div>}

    <div className="leave-history-head">
      <div>
        <h2>Uploaded Leave History</h2>
      </div>
      <div className="leave-danger-actions">
        <button className="danger-btn" onClick={deleteMonth} disabled={!monthFilter}>Delete Selected Month</button>
        <button className="danger-btn solid" onClick={deleteAll}>Delete All Leaves</button>
      </div>
    </div>

    <div className="leave-filters">
      <div><label>Search Employee</label><input placeholder="Employee ID / Name / Mobile / Designation" value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => { if (e.key === "Enter") loadHistory(); }} /></div>
      <div><label>Month/Year</label><input type="month" value={monthFilter} onChange={e => { setMonthFilter(e.target.value); loadHistory(search, e.target.value); }} /></div>
      <div className="leave-filter-action"><button className="light" onClick={() => loadHistory()}>Search</button></div>
      <div className="leave-filter-action"><button className="light" onClick={() => { setSearch(""); setMonthFilter(""); loadHistory("", ""); }}>Clear</button></div>
    </div>

    <div className="leave-summary-line"><b>{historyLoading ? <FourDotsLoader /> : `${history.length} record(s)`}</b>{monthFilter && <span>Month: {pickerToMonthYear(monthFilter)}</span>}</div>
    <div className="table-wrap leave-history-table">
      <table>
        <thead><tr><th>Month/Year</th><th>Employee ID</th><th>Employee</th><th>Mobile</th><th>Designation</th><th>Department</th><th>Leave</th><th>Reason / Remark</th><th>Actions</th></tr></thead>
        <tbody>
          {!historyLoading && history.length === 0 && <tr><td colSpan={9}>No leave records found.</td></tr>}
          {history.map(record => <tr key={record.id}>
            <td>{record.monthYear}</td>
            <td>{record.employee.employeeCode || "-"}</td>
            <td>{record.employee.name}</td>
            <td>{record.employee.mobile || "-"}</td>
            <td>{record.employee.designation || "-"}</td>
            <td>{record.employee.department || "-"}</td>
            <td><b>{record.leave}</b></td>
            <td>{record.reason || "-"}</td>
            <td><div className="action-buttons"><button className="light" onClick={() => { setEditing(record); setEditLeave(String(record.leave)); setEditReason(String(record.reason || "")); }}>Edit</button><button className="danger-btn small" onClick={() => deleteOne(record)}>Delete</button></div></td>
          </tr>)}
        </tbody>
      </table>
    </div>

    {editing && <div className="modal"><div className="modal-box leave-edit-modal">
      <button className="close" onClick={() => setEditing(null)}>×</button>
      <h2>Edit Leave</h2>
      <p><b>{editing.employee.name}</b> — {editing.monthYear}</p>
      <label>Leave</label><input type="number" min="0" step="0.5" value={editLeave} onChange={e => setEditLeave(e.target.value)} />
      <label>Reason / Remark</label><input value={editReason} onChange={e => setEditReason(e.target.value)} placeholder="Optional reason / remark" />
      <div className="leave-edit-actions"><button className="light" onClick={() => setEditing(null)}>Cancel</button><button className="primary" onClick={saveEdit}>Save Leave</button></div>
    </div></div>}
  </section>;
}

function ImportPreview({ title, data }: { title: string; data: any }) {
  return <div className="preview-box"><h3>{title}</h3><div className="preview-cards">{Object.entries(data).filter(([k]) => k !== "errors").map(([k, v]) => <div key={k}><span>{k}</span><b>{String(v)}</b></div>)}</div>{data.errors?.length ? <div className="preview-errors"><b>Error / Skipped Rows</b>{data.errors.slice(0, 20).map((e: any, i: number) => <p key={i}>Row {e.row}: {e.reason} {e.employeeCode || e.name || e.mobile || ""}</p>)}</div> : <div className="empty-state">No validation errors found.</div>}</div>;
}

function MyProfile({ user, leaves, loading, loadLeaves, showProfileLeaveData }: { user: User; leaves: LeaveInfo | null; loading: boolean; loadLeaves: (u: User) => Promise<void>; showProfileLeaveData: boolean }) {

useEffect(() => {
  loadLeaves(user);
}, [user.id]); 

  return (
  <section className="panel">
    <ProfileContent
      user={user}
      viewer={user}
      leaves={leaves}
      loading={loading}
      showProfileLeaveData={showProfileLeaveData}
    />
  </section>
);
}


function PasswordChangePanel({
  session,
  forced = false,
  onChanged,
  onLogout
}: {
  session: User;
  forced?: boolean;
  onChanged: (user: User) => void;
  onLogout?: () => void | Promise<void>;
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!currentPassword) return setMsg("Current password is required.");
    if (newPassword.length !== 6) return setMsg("New password must be exactly 6 characters.");
    if (newPassword === "1234") return setMsg("1234 cannot be used as your permanent password.");
    if (newPassword !== confirmPassword) return setMsg("New password and confirm password do not match.");

    setSaving(true);
    setMsg("Updating password...");
    try {
      const data = await api("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword })
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMsg("Password changed successfully.");
      onChanged(data.user);
    } catch (e: any) {
      setMsg(e.message || "Unable to change password.");
    } finally {
      setSaving(false);
    }
  }

  const form = <form className={forced ? "employee-form password-change-form forced-password-form" : "employee-form password-change-form"} onSubmit={changePassword}>
    <div><label>Current Password</label><input type={showPasswords ? "text" : "password"} value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} autoFocus={forced} /></div>
    <div><label>New Password</label><input type={showPasswords ? "text" : "password"} value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Exactly 6 characters" /></div>
    <div><label>Confirm New Password</label><input type={showPasswords ? "text" : "password"} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} /></div>
    <label className="show-passwords-row"><input type="checkbox" checked={showPasswords} onChange={e => setShowPasswords(e.target.checked)} /> Show passwords</label>
    {forced ? (
      <div className="password-change-actions">
        <button className="primary" type="submit" disabled={saving}>{saving ? "Updating..." : "Change Password"}</button>
        {onLogout && <button className="light" type="button" onClick={() => onLogout()}>Logout</button>}
      </div>
    ) : (
      <button className="primary" type="submit" disabled={saving}>{saving ? "Updating..." : "Change Password"}</button>
    )}
    {msg && <div className={msg.includes("successfully") ? "msg success" : "msg warn"}>{msg}</div>}
  </form>;

  if (forced) {
    return <div className="login-page"><div className="login-card password-change-card">
      <div className="logo-box">MS</div>
      <h1>Change Password</h1>
      <p>Your temporary password must be changed before you can continue.</p>
      {form}
    </div></div>;
  }

  return <section className="panel"><h1>Change Password</h1><p>Use your current password and choose a new permanent password.</p>{form}</section>;
}

function ResetPassword({ employees }: { employees: User[] }) {
  const [employeeId, setEmployeeId] = useState("");
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [showList, setShowList] = useState(false);
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");

  const normalizedSearch = employeeSearch.trim().toLowerCase();
  const filteredEmployees = employees
    .filter(e =>
      !normalizedSearch ||
      String(e.employeeCode || "").includes(normalizedSearch) ||
      e.name.toLowerCase().includes(normalizedSearch) ||
      e.mobile.includes(normalizedSearch) ||
      String(e.designation || "").toLowerCase().includes(normalizedSearch) ||
      String(e.department || "").toLowerCase().includes(normalizedSearch)
    )
    .sort((a, b) => a.name.localeCompare(b.name));

  const selectedEmployee = employees.find(e => e.id === employeeId);

  useEffect(() => {
    if (!showList) return;

    const closePicker = () => setShowList(false);
    const escClose = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowList(false);
    };

    // Delay keeps input click from closing the list immediately.
    const timer = window.setTimeout(() => {
      window.addEventListener("mousedown", closePicker);
      window.addEventListener("touchstart", closePicker);
      window.addEventListener("keydown", escClose);
    }, 0);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("mousedown", closePicker);
      window.removeEventListener("touchstart", closePicker);
      window.removeEventListener("keydown", escClose);
    };
  }, [showList]);

  async function resetPassword() {
    if (!employeeId) return setMsg("Please select employee.");
    if (!password.trim()) return setMsg("Please enter new password.");
    const employee = employees.find(e => e.id === employeeId);
    if (!employee) return setMsg("Employee not found.");

    try {
      await api(`/api/employees/${employeeId}`, {
        method: "PUT",
        body: JSON.stringify({
          name: employee.name,
          mobile: employee.mobile,
          password,
          passwordOnly: true,
          role: employee.role,
          designation: employee.designation || "",
          department: employee.department || "",
          branch: employee.branch || "",
          dob: employee.dob || "",
          doj: employee.doj || "",
          exitDate: employee.exitDate || "",
          status: employee.status || "ACTIVE"
        })
      });
      setPassword("");
      setMsg("Password reset successfully.");
    } catch (e: any) {
      setMsg(e.message);
    }
  }

  function chooseEmployee(e: User) {
    setEmployeeId(e.id);
    setEmployeeSearch(e.name);
    setShowList(false);
  }

  return <section className="panel reset-panel portrait-panel"><h1>Reset Password</h1><div className="reset-portrait">
    <div className="custom-picker" onMouseDown={e => e.stopPropagation()} onTouchStart={e => e.stopPropagation()}>
      <label>Employee Name</label>
      <input value={employeeSearch} onFocus={() => setShowList(true)} onClick={() => setShowList(true)} onChange={e => { setEmployeeSearch(e.target.value); setEmployeeId(""); setShowList(true); }} placeholder="Employee ID, name or mobile" />
      {showList && <div className="custom-picker-list">{filteredEmployees.length ? filteredEmployees.map(e => <button type="button" key={e.id} onMouseDown={event => { event.preventDefault(); chooseEmployee(e); }}><b>{e.employeeCode ? `${e.employeeCode} - ` : ""}{e.name}</b><span>{e.designation || "-"} | {e.department || "-"} | {e.mobile}</span></button>) : <div className="empty-state">No employees found.</div>}</div>}
      {selectedEmployee && <div className="selected-chip">{selectedEmployee.name}</div>}
    </div>
    <div><label>New Password</label><input value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter new password" /></div>
    <button className="primary" onClick={resetPassword}>Reset Password</button>
  </div>{msg && <div className="msg warn">{msg}</div>}</section>;
}

function ProfileModal({
  user,
  session,
  leaves,
  loading,
  onClose,
  employees,
  onSwitch,
  canDeleteBranchHistory,
  onBranchHistoryDeleted,
  showProfileLeaveData,
  canViewAssets
}: {
  user: User;
  session: User;
  leaves: LeaveInfo | null;
  loading: boolean;
  onClose: () => void;
  employees: User[];
  onSwitch: (u: User) => void;
  canDeleteBranchHistory: boolean;
  onBranchHistoryDeleted: () => void | Promise<void>;
  showProfileLeaveData: boolean;
  canViewAssets: boolean;
}) {
  useEffect(() => {
    const escClose = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", escClose);
    return () => window.removeEventListener("keydown", escClose);
  }, [onClose]);

  const ordered = [...employees].sort((a, b) => a.name.localeCompare(b.name));
  const index = ordered.findIndex(e => e.id === user.id);
  const previous = index > 0 ? ordered[index - 1] : null;
  const next = index >= 0 && index < ordered.length - 1 ? ordered[index + 1] : null;

  return <div className="modal" onMouseDown={onClose}>
    <div className="modal-box" onMouseDown={e => e.stopPropagation()}>
      <button className="close" type="button" aria-label="Close profile" onClick={onClose}>×</button>
      <div className="profile-switcher print-exclude"><button className="light" disabled={!previous} onClick={() => previous && onSwitch(previous)}>← Previous</button><select value={user.id} onChange={event => { const selected = ordered.find(e => e.id === event.target.value); if (selected) onSwitch(selected); }}>{ordered.map(employee => <option key={employee.id} value={employee.id}>{employee.employeeCode ? `${employee.employeeCode} — ` : ""}{employee.name} — {employee.mobile}</option>)}</select><button className="light" disabled={!next} onClick={() => next && onSwitch(next)}>Next →</button></div>
      <ProfileContent
  user={user}
  viewer={session}
  leaves={leaves}
  loading={loading}
  canDeleteBranchHistory={canDeleteBranchHistory}
  onBranchHistoryDeleted={onBranchHistoryDeleted}
  showProfileLeaveData={showProfileLeaveData}
  canViewAssets={canViewAssets}
  assetEmployees={employees}
/>
    </div>
  </div>;
}

function ProfileContent({
  user,
  viewer,
  leaves,
  loading,
  canDeleteBranchHistory = false,
  onBranchHistoryDeleted,
  showProfileLeaveData = false,
  canViewAssets = false,
  assetEmployees = []
}: {
  user: User;
  viewer: User;
  leaves: LeaveInfo | null;
  loading: boolean;
  canDeleteBranchHistory?: boolean;
  onBranchHistoryDeleted?: () => void | Promise<void>;
  showProfileLeaveData?: boolean;
  canViewAssets?: boolean;
  assetEmployees?: User[];
}) {
  const [employmentHistory, setEmploymentHistory] = useState<any[]>([]);
  const [leaveYearSelection, setLeaveYearSelection] = useState({ employeeId: "", year: "" });
  const ownEmployeeProfile = viewer.role === "EMPLOYEE" && viewer.id === user.id;
  const visibleMonth = (monthYear: string) => !ownEmployeeProfile || isProfileMonthSinceJoining(monthYear, user.doj);
  // Retain original row indexes so the existing balance/overuse calculation is untouched.
  const visibleBalanceRows = (leaves?.balance.rows || []).map((row, index) => ({ row, index })).filter(({ row }) => visibleMonth(row.monthYear));
  const visibleLeaveRecords = (leaves?.records || []).filter(row => visibleMonth(row.monthYear));
  const leaveYears = [...new Set(visibleLeaveRecords.map(row => row.monthYear.split("/")[1]).filter(Boolean))].sort((a, b) => Number(b) - Number(a));
  const currentLeaveYear = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", year: "numeric" }).format(new Date());
  const defaultLeaveYear = leaveYears.includes(currentLeaveYear) ? currentLeaveYear : leaveYears[0] || "";
  const selectedLeaveYear = leaveYearSelection.employeeId === user.id && leaveYears.includes(leaveYearSelection.year) ? leaveYearSelection.year : defaultLeaveYear;
  const monthwiseRecords = ownEmployeeProfile
    ? visibleLeaveRecords.filter(row => row.monthYear.split("/")[1] === selectedLeaveYear).sort((a, b) => (profileMonthKey(a.monthYear) || 0) - (profileMonthKey(b.monthYear) || 0))
    : visibleLeaveRecords;
  const attendanceMonths = viewer.role === "EMPLOYEE" && canViewAttendanceCalendar(viewer, user)
    ? attendanceCalendarMonths().filter(visibleMonth).filter(monthYear => !showProfileLeaveData ||
      !leaves?.balance.rows.some(row => row.monthYear === monthYear) && !leaves?.records.some(row => row.monthYear === monthYear))
    : [];

  useEffect(() => {
    let cancelled = false;
    api(`/api/employees/${user.id}/employment-history`)
      .then(data => { if (!cancelled) setEmploymentHistory(data.history || []); })
      .catch(() => { if (!cancelled) setEmploymentHistory([]); });
    return () => { cancelled = true; };
  }, [user.id]);

  async function deleteBranchTransfer(item: NonNullable<LeaveInfo["branchHistory"]>[number]) {
    if (!(await requestConfirm("Delete transfer history", `Delete ${item.fromBranch || "Not Assigned"} → ${item.toBranch === "UNASSIGNED" ? "Not Assigned" : item.toBranch} transfer record?`, "Delete"))) return;
    try {
      await api(`/api/employees/${user.id}/leaves?branchTransferId=${encodeURIComponent(item.id)}`, { method: "DELETE" });
      showToast("Branch transfer history deleted.", "success");
      await onBranchHistoryDeleted?.();
    } catch {
      // API helper already displays the error.
    }
  }

  return <div className="profile-content">
    <div className="profile-head">{avatar(user, true)}<div><h1>{user.name}</h1><p>{user.designation} | {user.department}{user.branch ? ` | ${user.branch}` : ""}</p></div><button className="light print-btn" onClick={() => window.print()}><span>▣</span> Print / PDF</button></div>
    <div className="profile-grid">
      <Info label="Employee ID" value={user.employeeCode || "-"} /><Info label="Mobile" value={user.mobile} /><Info label="DOB" value={user.dob} /><Info label="DOJ" value={user.doj} />
      <Info label="Working Period" value={totalWorkingPeriod(employmentHistory, user.doj, user.exitDate)} color={user.exitDate ? "red" : "green"} /><Info label="Designation" value={user.designation} /><Info label="Department" value={user.department} /><Info label="Branch" value={user.branch || "-"} />
{(user.floor || "").trim().toLowerCase() !== "support / non-floor" && <Info label="Floor" value={user.floor || "-"} />}
    </div>
{!viewer.isFloorManager && (
  <EmployeeNotes
    employee={user}
    viewer={viewer}
  />
)}

    {canViewAssets && (viewer.role === "ADMIN" || viewer.role === "HR") && <AssetHandover key={user.id} employeeId={user.id} employees={assetEmployees} />}

    {(() => {
      const actualBranchTransfers = (leaves?.branchHistory || []).filter(item => {
        const from = String(item.fromBranch || "").trim();
        const to = String(item.toBranch || "").trim();
        const isAssigned = (value: string) => value && value.toUpperCase() !== "UNASSIGNED" && value.toLowerCase() !== "not assigned";
        return isAssigned(from) && isAssigned(to) && from.toUpperCase() !== to.toUpperCase();
      });
      return actualBranchTransfers.length ? <><h2>Branch / Store Transfer History</h2><div className="mobile-cards-table branch-transfer-table"><table><thead><tr><th>Transfer Date</th><th>From</th><th>To</th><th>Updated By</th>{canDeleteBranchHistory && <th>Action</th>}</tr></thead><tbody>{actualBranchTransfers.map(item => <tr key={item.id}><td data-label="Transfer Date">{new Date(item.transferredAt).toLocaleDateString("en-GB")}</td><td data-label="From">{item.fromBranch}</td><td data-label="To">{item.toBranch}</td><td data-label="Updated By">{item.changedByName || "-"}</td>{canDeleteBranchHistory && <td data-label="Action"><button className="danger-btn" type="button" onClick={() => deleteBranchTransfer(item)}>Delete</button></td>}</tr>)}</tbody></table></div></> : null;
    })()}
    {attendanceMonths.length > 0 && <>
      <h2 className="print-exclude"><DashboardIcon name="calendar" /> Monthly Attendance</h2>
      {loading ? <FourDotsLoader label="Loading attendance months…" /> : <div className="mobile-cards-table monthwise-leave-table print-exclude"><table><thead><tr><th>Month/Year</th></tr></thead><tbody>
        {attendanceMonths.map(monthYear => <tr key={monthYear}><td data-label="Month/Year"><MonthlyAttendanceCalendar employee={user} monthYear={monthYear} /></td></tr>)}
      </tbody></table></div>}
    </>}
    {showProfileLeaveData && user.role !== "ADMIN" && <>
      <h2><DashboardIcon name="leaf" /> Leave Balance</h2>
      {loading && <div className="profile-loading"><FourDotsLoader label="Loading profile…" /></div>}
      {leaves && <>
        <div className="cards small"><div className="stat"><span>Financial Year</span><b>{leaves.balance.financialYear}</b></div><div className="stat"><span>Earned Till Current Month</span><b>{leaves.balance.earned}</b></div><div className="stat"><span>Used Leaves till Last Month</span><b>{leaves.balance.used}</b></div><div className="stat" style={{ borderColor: "#b9e4cd" }}><span>Current Balance till Month</span><b className="green">{leaves.balance.currentBalance}</b></div></div>
        {visibleBalanceRows.length > 0 && <div className={`mobile-cards-table leave-balance-table${ownEmployeeProfile ? ` ${profileMonths.expanded}` : ""}`}><table><thead><tr><th>Month/Year</th><th>Earned</th><th>Used</th><th>Balance</th></tr></thead><tbody>{visibleBalanceRows.map(({ row: r, index }) => {
          const previousBalance = index > 0 ? Number(leaves.balance.rows[index - 1]?.balance || 0) : 0;
          const availableThisMonth = previousBalance + Number(r.earned || 0);
          const isOverused = Number(r.used || 0) > availableThisMonth;
          const overuseCellStyle = isOverused ? { backgroundColor: "#fff8d8" } : undefined;
          return <tr key={r.monthYear}><td style={overuseCellStyle} data-label="Month/Year">{canViewAttendanceCalendar(viewer, user, r.monthYear) ? <MonthlyAttendanceCalendar employee={user} monthYear={r.monthYear} /> : r.monthYear}</td><td style={overuseCellStyle} data-label="Earned">{r.earned}</td><td style={overuseCellStyle} data-label="Used">{r.used}</td><td style={overuseCellStyle} data-label="Balance" className="green">{r.balance}</td></tr>;
        })}</tbody></table></div>}
        {visibleLeaveRecords.length > 0 && <>{ownEmployeeProfile ? <div className={`${profileMonths.heading} print-exclude`}><h2><DashboardIcon name="leaf" /> Monthwise Leaves</h2><label className={profileMonths.yearPicker}>Year<select aria-label="Monthwise Leaves year" value={selectedLeaveYear} onChange={event => setLeaveYearSelection({ employeeId: user.id, year: event.target.value })}>{leaveYears.map(year => <option key={year} value={year}>{year}</option>)}</select></label></div> : <h2 className="print-exclude"><DashboardIcon name="leaf" /> Monthwise Leaves</h2>}<div className="mobile-cards-table monthwise-leave-table print-exclude"><table><thead><tr><th>Month/Year</th><th>Leave</th><th>Reason / Remark</th></tr></thead><tbody>{monthwiseRecords.map(r => <tr key={r.id}><td data-label="Month/Year">{canViewAttendanceCalendar(viewer, user, r.monthYear) ? <MonthlyAttendanceCalendar employee={user} monthYear={r.monthYear} /> : r.monthYear}</td><td data-label="Leave">{r.leave}</td><td data-label="Reason / Remark">{r.reason || "-"}</td></tr>)}</tbody></table></div></>}
      </>}
    </>}
  </div>;
}

function Info({ label, value, color }: { label: string; value?: any; color?: string }) { return <div className="info"><span>{label}</span><b className={color || ""}>{value || "-"}</b></div>; }

function Reminder({ employees, canCreateMessage }: { employees: User[]; canCreateMessage: boolean }) {
  const [data, setData] = useState<any>({ today: [], upcomingBirthdays: [], todayAnniversaries: [], upcomingAnniversaries: [] });
  const [loading, setLoading] = useState(true);
  const [upcomingView, setUpcomingView] = useState<"birthdays" | "anniversaries" | null>(null);
  useEffect(() => { api("/api/reminders").then(setData).catch(() => null).finally(() => setLoading(false)); }, []);

  const birthdayCard = (u: User & { daysUntil?: number }) => <div className="birthday" key={`birthday-${u.id}-${u.daysUntil || 0}`}>{avatar(u)}<div><b>{u.name}</b><span>{u.designation} | {u.dob}{typeof u.daysUntil === "number" && u.daysUntil > 0 ? ` | In ${u.daysUntil} day${u.daysUntil === 1 ? "" : "s"}` : ""}</span></div><a className="light" href={mobileUrl(u.mobile) + "?text=" + encodeURIComponent(`Happy Birthday ${u.name}! Wishing you a wonderful year ahead. - Motisons`)} target="_blank">Wish</a></div>;
  const anniversaryCard = (u: User & { daysUntil?: number; years?: number }) => <div className="birthday" key={`anniversary-${u.id}-${u.daysUntil || 0}`}>{avatar(u)}<div><b>{u.name}</b><span>{u.designation} | {u.years || 0} Year{u.years === 1 ? "" : "s"}{typeof u.daysUntil === "number" && u.daysUntil > 0 ? ` | In ${u.daysUntil} day${u.daysUntil === 1 ? "" : "s"}` : ""}</span></div><a className="light" href={mobileUrl(u.mobile) + "?text=" + encodeURIComponent(`Congratulations ${u.name} on your work anniversary! Wishing you continued success with Motisons.`)} target="_blank">Wish</a></div>;

  if (loading) return <section><div className="reminder-loading"><SkeletonCards count={4} /></div></section>;

  return <section className="reminder-page">
    <div className="panel reminder-toolbar">
      <div className="reminder-toolbar-actions">
        <button className={upcomingView === "birthdays" ? "primary active" : "light"} type="button" onClick={() => setUpcomingView(value => value === "birthdays" ? null : "birthdays")}>Upcoming Birthdays ({data.upcomingBirthdays?.length || 0})</button>
        <button className={upcomingView === "anniversaries" ? "primary active" : "light"} type="button" onClick={() => setUpcomingView(value => value === "anniversaries" ? null : "anniversaries")}>Upcoming Anniversaries ({data.upcomingAnniversaries?.length || 0})</button>
      </div>
      {canCreateMessage && <MessageDraft employees={employees} />}
    </div>
    <h1 className="reminder-today-title">Today</h1>
    <div className="reminders reminder-today-grid">
      <div className="panel"><h2>Today&apos;s Birthdays</h2>{data.today?.length ? data.today.map((u: User) => birthdayCard(u)) : <div className="empty-state">No birthdays today.</div>}</div>
      <div className="panel"><h2>Today&apos;s Work Anniversaries</h2>{data.todayAnniversaries?.length ? data.todayAnniversaries.map((u: User & { years: number }) => anniversaryCard(u)) : <div className="empty-state">No work anniversaries today.</div>}</div>
    </div>
    {upcomingView === "birthdays" && <div className="panel reminder-upcoming-panel"><h2>Upcoming Birthdays - 30 Days</h2>{data.upcomingBirthdays?.length ? data.upcomingBirthdays.map((u: User & { daysUntil: number }) => birthdayCard(u)) : <div className="empty-state">No upcoming birthdays in the next 30 days.</div>}</div>}
    {upcomingView === "anniversaries" && <div className="panel reminder-upcoming-panel"><h2>Upcoming Work Anniversaries - 30 Days</h2>{data.upcomingAnniversaries?.length ? data.upcomingAnniversaries.map((u: User & { daysUntil: number; years: number }) => anniversaryCard(u)) : <div className="empty-state">No upcoming work anniversaries in the next 30 days.</div>}</div>}
  </section>;
}

function MessageDraft({ employees }: { employees: User[] }) {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("Dear Team, you are invited for the upcoming event. Kindly be present on time. - Motisons");
  const [type, setType] = useState("INFORMATION");
  const [selected, setSelected] = useState<string[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [res, setRes] = useState("");
  const [designation, setDesignation] = useState("All");
  const [department, setDepartment] = useState("All");

  const designations = Array.from(new Set(employees.map(e => e.designation).filter(Boolean) as string[])).sort();
  const departments = Array.from(new Set(employees.map(e => e.department).filter(Boolean) as string[])).sort();
  const visible = employees.filter(e => (designation === "All" || e.designation === designation) && (department === "All" || e.department === department));

  useEffect(() => {
    if (!open) return;
    const escClose = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", escClose);
    return () => window.removeEventListener("keydown", escClose);
  }, [open]);

  function toggleAll() {
    const ids = visible.map(e => e.id);
    const allSelected = ids.length > 0 && ids.every(id => selected.includes(id));
    setSelected(allSelected ? selected.filter(id => !ids.includes(id)) : Array.from(new Set([...selected, ...ids])));
  }

  async function send() {
    const fd = new FormData();
    fd.append("type", type);
    fd.append("text", msg);
    fd.append("employeeIds", selected.join(","));
    if (file) fd.append("attachment", file);
    try {
      const d = await api("/api/notifications", { method: "POST", body: fd });
      setRes(`Message saved and sent to ${d.sent} employees.`);
      setOpen(false);
    } catch (e: any) {
      setRes(e.message);
    }
  }

  return <div className="reminder-message-action"><button className="primary" onClick={() => setOpen(true)}>Create Message</button>{res && <div className="msg warn">{res}</div>}{open && <div className="modal" onMouseDown={() => setOpen(false)}><div className="modal-box wide" onMouseDown={e => e.stopPropagation()}><button className="close" type="button" onClick={() => setOpen(false)}>×</button><div className="draft"><div><h2>Message Draft</h2><label>Type</label><select value={type} onChange={e => setType(e.target.value)}><option>INVITATION</option><option>INFORMATION</option><option>CELEBRATION</option><option>NOTICE</option></select><label>Attachment</label><input type="file" onChange={e => setFile(e.target.files?.[0] || null)} /><label>Message Text</label><textarea value={msg} onChange={e => setMsg(e.target.value)} /></div><div><h2>Select Employees</h2><div className="draft-filters"><select value={designation} onChange={e => setDesignation(e.target.value)}><option>All</option>{designations.map(d => <option key={d}>{d}</option>)}</select><select value={department} onChange={e => setDepartment(e.target.value)}><option>All</option>{departments.map(d => <option key={d}>{d}</option>)}</select></div><button className="light" onClick={toggleAll}>Select All Visible</button><div className="pick-list">{visible.map(e => <label key={e.id}><input type="checkbox" checked={selected.includes(e.id)} onChange={ev => setSelected(ev.target.checked ? [...selected, e.id] : selected.filter(x => x !== e.id))} /> <b>{e.name}</b><span>{e.designation} | {e.department}</span></label>)}</div><button className="primary" onClick={send}>Send Message</button></div></div></div></div>}</div>;
}


function RecycleBin() {
  const [filter, setFilter] = useState<"all" | "employees" | "leaves">("all");
  const [data, setData] = useState<any>({ employees: [], leaves: [], retentionDays: 30 });
  const [loading, setLoading] = useState(true);

  async function load(nextFilter = filter) {
    setLoading(true);
    try {
      const result = await api(`/api/recycle-bin?type=${nextFilter}`);
      setData(result);
    } catch {
      setData({ employees: [], leaves: [], retentionDays: 30 });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(filter); }, [filter]);

  async function act(type: "employee" | "leave", id: string, action: "RESTORE" | "PERMANENT_DELETE", label: string) {
    const permanent = action === "PERMANENT_DELETE";
    if (!(await requestConfirm(
      permanent ? "Permanent Delete" : "Restore from Recycle Bin",
      permanent ? `Permanently delete ${label}? This cannot be undone.` : `Restore ${label}?`,
      permanent ? "Permanent Delete" : "Restore"
    ))) return;
    try {
      await api("/api/recycle-bin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, id, action })
      });
      showToast(permanent ? "Record permanently deleted." : "Record restored successfully.", "success");
      await load();
    } catch {
      // API helper already shows the restore/permanent-delete error, including conflicts.
    }
  }

  const employees = data.employees || [];
  const leaves = data.leaves || [];

  return <section className="panel recycle-bin-page">
    <div className="recycle-head"><div><h1>Recycle Bin</h1><p className="hint">Deleted records are kept for {data.retentionDays || 30} days, then permanently deleted automatically.</p></div><button className="light" onClick={() => load()}>Refresh</button></div>
    <div className="recycle-filters">
      <button className={filter === "all" ? "light active" : "light"} onClick={() => setFilter("all")}>All</button>
      <button className={filter === "employees" ? "light active" : "light"} onClick={() => setFilter("employees")}>Employees</button>
      <button className={filter === "leaves" ? "light active" : "light"} onClick={() => setFilter("leaves")}>Leaves</button>
    </div>
    {loading ? <div className="recycle-loading"><SkeletonCards count={3} /></div> : <>
      {(filter === "all" || filter === "employees") && <div className="recycle-section"><h2>Deleted Employees <span className="pill">{employees.length}</span></h2><div className="table-wrap"><table><thead><tr><th>Employee ID</th><th>Name</th><th>Mobile</th><th>Designation</th><th>Department</th><th>Deleted By</th><th>Deleted At</th><th>Actions</th></tr></thead><tbody>{employees.length ? employees.map((item: any) => <tr key={item.id}><td>{item.employeeCode || "-"}</td><td><b>{item.name}</b></td><td>{item.mobile}</td><td>{item.designation || "-"}</td><td>{item.department || "-"}</td><td>{item.deletedByName || "-"}</td><td>{item.deletedAt ? new Date(item.deletedAt).toLocaleString() : "-"}</td><td><div className="action-buttons"><button className="light" onClick={() => act("employee", item.id, "RESTORE", item.name)}>Restore</button><button className="danger-btn small" onClick={() => act("employee", item.id, "PERMANENT_DELETE", item.name)}>Permanent Delete</button></div></td></tr>) : <tr><td colSpan={8}>No deleted employees.</td></tr>}</tbody></table></div></div>}
      {(filter === "all" || filter === "leaves") && <div className="recycle-section"><h2>Deleted Leaves <span className="pill">{leaves.length}</span></h2><div className="table-wrap"><table><thead><tr><th>Employee</th><th>Month/Year</th><th>Leave</th><th>Reason / Remark</th><th>Deleted By</th><th>Deleted At</th><th>Actions</th></tr></thead><tbody>{leaves.length ? leaves.map((item: any) => <tr key={item.id}><td><b>{item.employee?.name || "-"}</b>{item.employee?.deletedAt && <small className="recycle-parent-note"> Employee also deleted</small>}</td><td>{item.monthYear}</td><td>{item.leave}</td><td>{item.reason || "-"}</td><td>{item.deletedByName || "-"}</td><td>{item.deletedAt ? new Date(item.deletedAt).toLocaleString() : "-"}</td><td><div className="action-buttons"><button className="light" onClick={() => act("leave", item.id, "RESTORE", `${item.employee?.name || "employee"} - ${item.monthYear}`)}>Restore</button><button className="danger-btn small" onClick={() => act("leave", item.id, "PERMANENT_DELETE", `${item.employee?.name || "employee"} - ${item.monthYear}`)}>Permanent Delete</button></div></td></tr>) : <tr><td colSpan={7}>No deleted leave records.</td></tr>}</tbody></table></div></div>}
    </>}
  </section>;
}

function SystemHealth() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try { setData(await api("/api/system-health")); }
    catch { setData(null); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  return <section className="panel system-health-page">
    <div className="system-health-head"><div><h1>System Health</h1></div><button className="light" onClick={load}>Refresh</button></div>
    {loading ? <SkeletonCards count={4} /> : data ? <>
      <div className="health-cards">
        <div className="health-card"><span>App Server</span><b className="health-ok">{data.server}</b></div>
        <div className="health-card"><span>Database</span><b className={data.database === "CONNECTED" ? "health-ok" : "health-bad"}>{data.database}</b></div>
        <div className="health-card"><span>Recycle Retention</span><b>{data.recycleBin?.retentionDays || 30} Days</b></div>
        <div className="health-card"><span>Recycle Bin</span><b>{(data.recycleBin?.deletedEmployees || 0) + (data.recycleBin?.deletedLeaves || 0)} Records</b></div>
      </div>
      <div className="health-detail"><div><span>Deleted Employees</span><b>{data.recycleBin?.deletedEmployees || 0}</b></div><div><span>Deleted Leaves</span><b>{data.recycleBin?.deletedLeaves || 0}</b></div><div><span>Auto Cleaned Now</span><b>{(data.recycleBin?.autoCleaned?.employees || 0) + (data.recycleBin?.autoCleaned?.leaves || 0)}</b></div><div><span>Checked At</span><b>{data.checkedAt ? new Date(data.checkedAt).toLocaleString() : "-"}</b></div></div>
    </> : <div className="msg error">System health could not be loaded.</div>}
  </section>;
}

function AuditTrail() {
  const [rows, setRows] = useState<any[]>([]);
  const [filters, setFilters] = useState({ action: "All", search: "", from: "", to: "" });

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.action !== "All") params.set("action", filters.action);
    if (filters.search) params.set("search", filters.search);
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);
    api(`/api/audit?${params}`).then(d => setRows(d.logs)).catch(() => setRows([]));
  }, [filters]);

  const actions = ["All", "ADD_EMPLOYEE", "UPDATE_EMPLOYEE", "DELETE_EMPLOYEE", "IMPORT_EMPLOYEES", "BULK_ACTIVATE_EMPLOYEES", "BULK_DEACTIVATE_EMPLOYEES", "BULK_CHANGE_DEPARTMENT", "BULK_DELETE_EMPLOYEES", "BULK_EXPORT_EMPLOYEES", "IMPORT_LEAVES", "CREATE_NOTIFICATION", "RESET_PASSWORD_OR_UPDATE_EMPLOYEE", "UPDATE_PERMISSIONS"];

  return <section className="panel"><h1>Audit Trail</h1><div className="notification-filters"><select value={filters.action} onChange={e => setFilters({ ...filters, action: e.target.value })}>{actions.map(a => <option key={a}>{a}</option>)}</select><input placeholder="Search actor / target / detail" value={filters.search} onChange={e => setFilters({ ...filters, search: e.target.value })} /><input type="date" value={filters.from} onChange={e => setFilters({ ...filters, from: e.target.value })} /><input type="date" value={filters.to} onChange={e => setFilters({ ...filters, to: e.target.value })} /></div>{rows.length ? <div className="table-wrap audit-table"><table><thead><tr><th>Date</th><th>Action</th><th>Actor</th><th>Target</th><th>Details</th></tr></thead><tbody>{rows.map(r => <tr key={r.id}><td>{new Date(r.createdAt).toLocaleString()}</td><td>{r.action}</td><td>{r.actorName || "-"}</td><td>{r.target || "-"}</td><td>{r.details || "-"}</td></tr>)}</tbody></table></div> : <div className="empty-state">No activity found.</div>}</section>;
}

function LoginHistory() {
  const [rows, setRows] = useState<any[]>([]);
  const [summary, setSummary] = useState({ total: 0, success: 0, failed: 0 });
  const [filters, setFilters] = useState({ status: "All", search: "", from: "", to: "" });
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.status !== "All") params.set("status", filters.status);
    if (filters.search) params.set("search", filters.search);
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);
    api(`/api/login-history?${params.toString()}`).then(data => {
      setRows(data.attempts || []);
      setSummary(data.summary || { total: 0, success: 0, failed: 0 });
      setMsg("");
    }).catch((e: any) => {
      setRows([]);
      setMsg(e.message);
    });
  }, [filters]);

  return <section className="panel"><h1>Login History</h1>
    <div className="cards small login-summary"><div className="stat"><span>Total Attempts</span><b>{summary.total}</b></div><div className="stat"><span>Successful</span><b>{summary.success}</b></div><div className="stat"><span>Failed Attempts</span><b>{summary.failed}</b></div></div>
    <div className="notification-filters"><select value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })}><option>All</option><option>Success</option><option>Failed</option></select><input placeholder="Search user / mobile / IP" value={filters.search} onChange={e => setFilters({ ...filters, search: e.target.value })} /><input type="date" value={filters.from} onChange={e => setFilters({ ...filters, from: e.target.value })} /><input type="date" value={filters.to} onChange={e => setFilters({ ...filters, to: e.target.value })} /></div>
    {msg && <div className="msg warn">{msg}</div>}
    {rows.length ? <div className="table-wrap login-history-table"><table><thead><tr><th>Date / Time</th><th>Status</th><th>User / Mobile</th><th>Employee</th><th>IP Address</th><th>Exact Location</th><th>Accuracy</th><th>Reason</th></tr></thead><tbody>{rows.map(row => {
      const hasGps = Number.isFinite(row.latitude) && Number.isFinite(row.longitude);
      return <tr key={row.id}><td>{new Date(row.createdAt).toLocaleString()}</td><td><span className={row.success ? "pill ok" : "pill danger"}>{row.success ? "SUCCESS" : "FAILED"}</span></td><td>{row.username}</td><td>{row.employeeName || "-"}</td><td>{row.ipAddress || "-"}</td><td>{hasGps ? <div className="login-location-cell"><b>{Number(row.latitude).toFixed(6)}, {Number(row.longitude).toFixed(6)}</b><a href={`https://www.google.com/maps?q=${row.latitude},${row.longitude}`} target="_blank" rel="noreferrer">Open Map</a></div> : "-"}</td><td>{hasGps && Number.isFinite(row.locationAccuracy) ? `±${Math.round(Number(row.locationAccuracy))} m` : "-"}</td><td>{row.success ? "-" : row.reason || "Login failed."}</td></tr>;
    })}</tbody></table></div> : !msg && <div className="empty-state">No login attempts found.</div>}
  </section>;
}

function RegisteredDevices() {
  const [rows, setRows] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [busyId, setBusyId] = useState("");

  const load = () => {
    api("/api/registered-devices").then(data => {
      setRows(data.devices || []);
      setMsg("");
    }).catch((e: any) => {
      setRows([]);
      setMsg(e.message);
    });
  };

  useEffect(() => { load(); }, []);

  async function act(row: any, action: "unbind" | "block" | "unblock") {
    const wording = action === "unbind"
      ? `Remove device registration for ${row.employeeName}? Another employee will then be able to register this device.`
      : action === "block"
        ? `Block this device for ${row.employeeName}? Login from this registered device will stop.`
        : `Unblock this device for ${row.employeeName}?`;
    if (!window.confirm(wording)) return;
    try {
      setBusyId(row.id);
      const data = await api("/api/registered-devices", {
        method: "POST",
        body: JSON.stringify({ id: row.id, action })
      });
      setMsg(data.message || "Device updated.");
      load();
    } catch (e: any) {
      setMsg(e.message || "Unable to update device.");
    } finally {
      setBusyId("");
    }
  }

  const uniqueEmployees = new Set(rows.map(row => String(row.employeeId || row.employeeName || "").trim()).filter(Boolean)).size;
  const activeDevices = rows.filter(row => !row.isBlocked).length;

  return <section className="panel"><h1>Registered Devices</h1>
    <div className="cards small login-summary"><div className="stat"><span>Unique Employees Logged In</span><b>{uniqueEmployees}</b></div><div className="stat"><span>Total Registered Devices</span><b>{rows.length}</b></div><div className="stat"><span>Active Devices</span><b>{activeDevices}</b></div></div>
    <div className="msg info">One registered device can be used by only one employee. Logout does not remove the registration.</div>
    {msg && <div className="msg warn">{msg}</div>}
    {rows.length ? <div className="table-wrap registered-device-table"><table><thead><tr><th>Employee</th><th>Device</th><th>First Registered</th><th>Last Used</th><th>Last IP</th><th>Status</th><th>Action</th></tr></thead><tbody>{rows.map(row => <tr key={row.id}>
      <td><b>{row.employeeName}</b></td>
      <td>{row.deviceLabel || "Unknown device"}</td>
      <td>{new Date(row.firstSeenAt).toLocaleString()}</td>
      <td>{new Date(row.lastSeenAt).toLocaleString()}</td>
      <td>{row.lastIpAddress || "-"}</td>
      <td><span className={row.isBlocked ? "pill danger" : "pill ok"}>{row.isBlocked ? "BLOCKED" : "ACTIVE"}</span></td>
      <td><div className="device-actions">
        <button className="light" type="button" disabled={busyId === row.id} onClick={() => act(row, row.isBlocked ? "unblock" : "block")}>{row.isBlocked ? "Unblock" : "Block"}</button>
        <button className="danger" type="button" disabled={busyId === row.id} onClick={() => act(row, "unbind")}>Unbind</button>
      </div></td>
    </tr>)}</tbody></table></div> : !msg && <div className="empty-state">No registered devices found.</div>}
  </section>;
}

function ExportData() {
  const exports = [
    ["Employees", "employees"],
    ["Leaves", "leaves"],
    ["Notifications", "notifications"],
    ["Chats", "chats"]
  ];

  return <section className="panel"><h1>Backup / Export Data</h1><div className="export-grid">{exports.map(([label, type]) => <a key={type} className="export-card" href={`/api/export?type=${type}`} target="_blank"><b>{label}</b><span>Download CSV</span></a>)}</div></section>;
}

function ChatAudit() {
  const [threads, setThreads] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<any>(null);
  const [loadingId, setLoadingId] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    api("/api/chat/audit").then(data => {
      setThreads(data.threads || []);
      setMsg("");
    }).catch((e: any) => setMsg(e.message || "Unable to load chat audit."));
  }, []);

  const filtered = threads.filter((thread: any) => {
    const haystack = [
      ...(thread.participants || []).flatMap((p: any) => [p.name, p.employeeCode, p.mobile, p.department, p.designation]),
      thread.lastMessage?.text,
      thread.lastMessage?.attachmentName
    ].filter(Boolean).join(" ").toLowerCase();
    return !q.trim() || haystack.includes(q.trim().toLowerCase());
  });

  async function openConversation(thread: any) {
    try {
      setLoadingId(thread.id);
      const data = await api(`/api/chat/audit?threadId=${encodeURIComponent(thread.id)}`);
      setSelected(data.conversation || null);
      setMsg("");
    } catch (e: any) {
      setMsg(e.message || "Unable to open conversation.");
    } finally {
      setLoadingId("");
    }
  }

  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected]);

  return <section className="panel">
    <div className="section-head"><div><h1>Chat Audit</h1><p className="muted">Read-only Admin view of employee conversations.</p></div><span className="pill info">{threads.length} Conversations</span></div>
    <div className="filters one-line"><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search employee name, ID, mobile or message" /></div>
    {msg && <div className="msg warn">{msg}</div>}
    {filtered.length ? <div className="table-wrap"><table><thead><tr><th>Employees</th><th>Last Message</th><th>Last Activity</th><th>Total Messages</th><th>Action</th></tr></thead><tbody>{filtered.map((thread: any) => {
      const names = (thread.participants || []).map((p: any) => p.name).join(" ↔ ") || "Unknown";
      const detail = (thread.participants || []).map((p: any) => [p.employeeCode, p.mobile].filter(Boolean).join(" / ")).filter(Boolean).join("  •  ");
      return <tr key={thread.id}><td><b>{names}</b>{detail && <small className="table-subtext">{detail}</small>}</td><td>{thread.lastMessage?.text || (thread.lastMessage?.attachmentName ? `Attachment: ${thread.lastMessage.attachmentName}` : "-")}</td><td>{thread.updatedAt ? new Date(thread.updatedAt).toLocaleString() : "-"}</td><td><b>{thread.messageCount || 0}</b></td><td><button className="light" type="button" disabled={loadingId === thread.id} onClick={() => openConversation(thread)}>{loadingId === thread.id ? "Opening..." : "Open Conversation"}</button></td></tr>;
    })}</tbody></table></div> : <div className="empty-state">No conversation found.</div>}

    {selected && <div
      role="dialog"
      aria-modal="true"
      onMouseDown={e => { if (e.target === e.currentTarget) setSelected(null); }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        background: "rgba(7, 31, 52, 0.55)",
        backdropFilter: "blur(3px)"
      }}
    >
      <div
        onMouseDown={e => e.stopPropagation()}
        style={{
          width: "min(920px, 96vw)",
          maxHeight: "88vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          borderRadius: "22px",
          border: "1px solid #b9dcf4",
          background: "#fff",
          boxShadow: "0 24px 70px rgba(0, 0, 0, 0.28)"
        }}
      >
        <div className="section-head" style={{ padding: "18px 20px", margin: 0, borderBottom: "1px solid #d8eaf7", flexShrink: 0 }}>
          <div><h2 style={{ margin: 0 }}>{(selected.participants || []).map((p: any) => p.name).join(" ↔ ")}</h2><p className="muted" style={{ marginBottom: 0 }}>{selected.messages?.length || 0} messages • Read-only</p></div>
          <button className="danger" type="button" aria-label="Close" onClick={() => setSelected(null)} style={{ minWidth: "44px", minHeight: "44px", borderRadius: "12px", fontSize: "20px" }}>✕</button>
        </div>
        <div className="chat-messages" style={{ flex: 1, minHeight: 0, maxHeight: "calc(88vh - 90px)", overflowY: "auto", padding: "18px 20px" }}>{selected.messages?.length ? selected.messages.map((m: any) => <div className="bubble" key={m.id}><b>{m.senderName}</b><p>{m.text || ""}</p>{m.attachmentUrl && <a href={m.attachmentUrl} target="_blank" rel="noreferrer">{m.attachmentName || "Attachment"}</a>}<small>{new Date(m.createdAt).toLocaleString()} {m.isEdited ? "• edited" : ""}</small></div>) : <div className="empty-state">No messages in this conversation.</div>}</div>
      </div>
    </div>}
  </section>;
}

function LoginExportCenter({ canViewLoginHistory, canExportData }: { canViewLoginHistory: boolean; canExportData: boolean }) {
  const [tab, setTab] = useState<"login" | "devices" | "chatAudit" | "export">(canViewLoginHistory ? "login" : "export");
  return <>
    <div className="panel combined-tool-tabs">
      {canViewLoginHistory && <button className={tab === "login" ? "primary active" : "light"} type="button" onClick={() => setTab("login")}>Login History</button>}
      {canViewLoginHistory && <button className={tab === "devices" ? "primary active" : "light"} type="button" onClick={() => setTab("devices")}>Registered Devices</button>}
      <button className={tab === "chatAudit" ? "primary active" : "light"} type="button" onClick={() => setTab("chatAudit")}>Chat Audit</button>
      {canExportData && <button className={tab === "export" ? "primary active" : "light"} type="button" onClick={() => setTab("export")}>Export Data</button>}
    </div>
    {tab === "login" && canViewLoginHistory ? <LoginHistory /> : tab === "devices" && canViewLoginHistory ? <RegisteredDevices /> : tab === "chatAudit" ? <ChatAudit /> : canExportData ? <ExportData /> : null}
  </>;
}

function LeaveReports() {
  const [report, setReport] = useState<any>(null);

  useEffect(() => { api("/api/reports/leaves").then(setReport).catch(() => setReport(null)); }, []);

  if (!report) return <section className="panel"><h1>Leave Reports</h1><FourDotsLoader label="Loading report..." /></section>;

  return <section className="panel"><h1>Leave Reports</h1><div className="cards small"><div className="stat"><span>Financial Year</span><b>{report.financialYear}</b></div><div className="stat"><span>Current Month</span><b>{report.currentMonth}</b></div><div className="stat"><span>Current Month Used</span><b>{report.currentMonthUsed}</b></div></div>
    <h2>Department Wise Leave</h2><div className="table-wrap"><table><thead><tr><th>Department</th><th>Employees</th><th>Earned</th><th>Used</th><th>Balance</th></tr></thead><tbody>{report.departments.map((r: any) => <tr key={r.department}><td>{r.department}</td><td>{r.employees}</td><td>{r.earned}</td><td>{r.used}</td><td>{r.balance}</td></tr>)}</tbody></table></div>
    <h2>Highest Leave Employees</h2><div className="table-wrap"><table><thead><tr><th>S.No</th><th>Name</th><th>Department</th><th>Designation</th><th>Used</th><th>Balance</th></tr></thead><tbody>{report.highestLeaves.map((r: any, i: number) => <tr key={r.id}><td>{i + 1}</td><td>{r.name}</td><td>{r.department}</td><td>{r.designation}</td><td>{r.used}</td><td>{r.balance}</td></tr>)}</tbody></table></div>
  </section>;
}

function PermissionsPanel({ session }: { session: User }) {
  const [permissions, setPermissions] = useState<any>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => { api("/api/permissions").then(d => setPermissions(d.permissions)).catch((e: any) => setMsg(e.message)); }, []);

  async function save() {
    try {
      await api("/api/permissions", { method: "POST", body: JSON.stringify(permissions) });
      setMsg("Permissions saved.");
      showToast("Permissions saved.", "success");
    } catch (e: any) {
      setMsg(e.message);
    }
  }

  if (!permissions) return <section className="panel"><h1>Role Permission Control</h1>{msg ? <div className="msg error">{msg}</div> : <div className="permission-skeleton"><SkeletonCards count={4} /></div>}</section>;

  const menuRows = [
    ["hrMenuDashboard", "Dashboard"],
    ["hrMenuEmployees", "Employees Details"],
    ["hrMenuAddUpload", "Add / Upload"],
    ["hrMenuLeaveRequests", "Leave Requests"],
["hrMenuHelpTickets", "Help Tickets"],
["hrMenuReporting", "Reporting Management"],
    ["hrMenuAssetHandover", "Asset Handover"],
    ["hrMenuReminder", "Reminder"],
    ["hrMenuNotifications", "Notification Center"],
    ["hrMenuChat", "Chat"],
    ["hrMenuResetPassword", "Reset Password"],
    ["hrMenuLoginExport", "Login / Export"],
    ["hrMenuRecycleBin", "Recycle Bin"]
  ];
  const chatAccessRows = [
    ["employeePeerChatAllowed", "Normal Employee → Same Department Employee Chat"]
  ];
  const actionRows = [
    ["hrCanAddEmployee", "Add or import employees"],
    ["hrCanEditEmployee", "Edit employees and bulk status/department"],
    ["hrCanDeleteEmployee", "Delete employees"],
    ["hrCanResetPassword", "Reset employee passwords"],
    ["hrCanUploadLeaves", "Upload, add, edit or delete leave records"],
    ["hrCanReviewLeaveRequests", "Approve or reject leave requests"],
["hrCanManageHelpTickets", "View, update and resolve Help Tickets"],
 [
    "hrCanManageReports",
    "Upload, replace, edit and delete employee reports"
  ],
    ["hrCanManageAssetHandover", "Add, edit, transfer and receive handovers"],
    ["hrCanCreateNotifications", "Create messages / notifications"],
    ["hrCanViewLoginHistory", "View login history"],
    ["hrCanExportData", "Export system and employee data"],
    ["hrCanManageRecycleBin", "View, restore or permanently delete Recycle Bin records"]
  ];
  const permissionRow = ([key, label]: string[]) => <label className="permission-row" key={key}><span>{label}</span><select disabled={session.role !== "ADMIN"} value={permissions[key] ?? "false"} onChange={e => setPermissions({ ...permissions, [key]: e.target.value })}><option value="true">Show / Allow</option><option value="false">Hide / Block</option></select></label>;

  return <section className="panel permission-panel"><h1>Role Permission Control</h1><p className="permission-help">Control HR rights and employee chat access.</p>{session.role === "ADMIN" && <SchemeVisibilityPermissions />}<div className="permission-groups"><div><h2>Menu Visibility</h2>{menuRows.map(permissionRow)}</div><div><h2>Action Rights</h2>{actionRows.map(permissionRow)}</div><div><h2>Chat Access Control</h2>{chatAccessRows.map(permissionRow)}<p className="hint">Block = normal employees cannot chat with other normal employees. They can still chat with their Team Head / Floor Manager / HR / Admin. Allow = same-department employee-to-employee chat is enabled; cross-department chat stays blocked.</p></div></div>{session.role === "ADMIN" && <button className="primary permission-save" onClick={save}>Save Permissions</button>}{msg && <div className="msg warn">{msg}</div>}</section>;
}

// Employee-specific opt-in; controls are separate from HR role permissions.
function SchemeVisibilityPermissions() {
  type Entry = { id: string; name: string; employeeCode?: string | null; branch?: string | null; designation?: string | null; visible: boolean };
  const [employees, setEmployees] = useState<Entry[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    fetch("/api/permissions/schemes", { cache: "no-store" })
      .then(async r => { const json = await r.json(); if (!r.ok || !json.ok) throw new Error(json.error || "Cannot load employees"); return json.data.employees as Entry[]; })
      .then(rows => { if (active) setEmployees(rows); })
      .catch(e => { if (active) setError(String(e?.message || e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  async function change(employee: Entry, visible: boolean) {
    setSavingId(employee.id);
    setError("");
    try {
      const response = await fetch("/api/permissions/schemes", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId: employee.id, visible })
      });
      const json = await response.json();
      if (!response.ok || !json.ok) throw new Error(json.error || "Unable to update permission");
      setEmployees(current => current.map(row => row.id === employee.id ? { ...row, visible } : row));
      showToast(`${employee.name}: Scheme & Incentives ${visible ? "shown" : "hidden"}.`, "success");
    } catch (e: any) {
      setError(e?.message || "Unable to update permission");
    } finally { setSavingId(""); }
  }
  const matched = employees.filter(e => `${e.name} ${e.employeeCode || ""} ${e.branch || ""}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="panel" style={{ marginBottom: 16 }}>
    <h2>Scheme &amp; Incentives — Employee Visibility</h2>
    <p className="hint">Default: Hidden for everyone. Show permission only for selected employees. Changes save immediately.</p>
    <input aria-label="Search employee scheme visibility" placeholder="Search employee name / ID / branch" value={query} onChange={e => setQuery(e.target.value)} style={{ maxWidth: 420, marginBottom: 10 }} />
    {loading && <FourDotsLoader label="Loading employees..." />}
    {error && <p className="msg error" role="alert">{error}</p>}
    {!loading && <div style={{ maxHeight: 360, overflowY: "auto", border: "1px solid #cee2ef", borderRadius: 12 }}>
      {matched.map(e => <div key={e.id} className="permission-row" style={{ display: "flex", gap: 12, alignItems: "center", justifyContent: "space-between", padding: "9px 12px", borderBottom: "1px solid #e2ebf2" }}>
        <span style={{ minWidth: 0, overflowWrap: "anywhere" }}><b>{e.name}</b> <small>({e.employeeCode || "—"} · {e.branch || "—"})</small></span>
        <select aria-label={`Scheme visibility for ${e.name}`} value={e.visible ? "show" : "hide"} disabled={savingId !== ""} onChange={event => change(e, event.target.value === "show")} style={{ width: 132, minWidth: 110 }}>
          <option value="hide">Hide</option><option value="show">Show</option>
        </select>
      </div>)}
      {!matched.length && <p style={{ padding: 14 }}>No matching employees.</p>}
    </div>}
  </div>;
}

function ReportingPanel({
  session,
  employees,
  canManage,
  onReportingChanged
}: {
  session: User;
  employees: User[];
  canManage: boolean;
  onReportingChanged?: (
    value: boolean
  ) => void;
}) {
  const [viewingReport, setViewingReport] = useState<{ id: string; title: string } | null>(null);
  const manager =
    session.role === "ADMIN" ||
    session.role === "HR";

  const [selectedEmployeeId,
    setSelectedEmployeeId] =
    useState(
      manager
        ? ""
        : session.id
    );

  const [employee,
    setEmployee] =
    useState<any>(null);

  const [reports,
    setReports] =
    useState<any[]>([]);

  const [loading,
    setLoading] =
    useState(false);

  const [saving,
    setSaving] =
    useState(false);

  const [msg,
    setMsg] =
    useState("");

  const [search,
    setSearch] =
    useState("");

  const [form,
    setForm] =
    useState({
      title: "",
      fromDate: "",
      toDate: ""
    });

  const [file,
    setFile] =
    useState<File | null>(
      null
    );

  const [editing,
    setEditing] =
    useState<any | null>(
      null
    );

  const [editForm,
    setEditForm] =
    useState({
      title: "",
      fromDate: "",
      toDate: ""
    });

  const [replacementFile,
    setReplacementFile] =
    useState<File | null>(
      null
    );

  const fileRef =
    useRef<HTMLInputElement>(
      null
    );

  const replaceFileRef =
    useRef<HTMLInputElement>(
      null
    );

  const pasteZoneRef =
    useRef<HTMLDivElement>(
      null
    );

  function isAllowedReportFile(
    candidate: File
  ) {
    const name = candidate.name
      .toLowerCase();
    const type = (candidate.type || "")
      .toLowerCase();

    return (
      type === "application/pdf" ||
      type === "image/jpeg" ||
      type === "image/png" ||
      type === "image/webp" ||
      name.endsWith(".pdf") ||
      name.endsWith(".jpg") ||
      name.endsWith(".jpeg") ||
      name.endsWith(".png") ||
      name.endsWith(".webp")
    );
  }

  function attachReportFile(
    candidate: File | null,
    source: "upload" | "paste" = "upload"
  ) {
    if (!candidate) {
      setFile(null);
      return;
    }

    if (!isAllowedReportFile(candidate)) {
      setMsg(
        "Only PDF, JPG, JPEG, PNG or WEBP files are allowed."
      );
      return;
    }

    if (candidate.size > 4 * 1024 * 1024) {
      setMsg(
        "Report file must be 4 MB or smaller."
      );
      return;
    }

    setFile(candidate);
    setMsg(
      source === "paste"
        ? `Pasted file ready: ${candidate.name}`
        : ""
    );
  }

  function handleReportPaste(
    event: React.ClipboardEvent<HTMLDivElement>
  ) {
    const clipboardFiles =
      Array.from(
        event.clipboardData?.files || []
      );

    const pastedFile =
      clipboardFiles.find(
        item => isAllowedReportFile(item)
      ) || null;

    if (!pastedFile) {
      setMsg(
        "No PDF or supported image found in clipboard. Copy the file from your folder, click this box and press Ctrl+V."
      );
      return;
    }

    event.preventDefault();
    attachReportFile(
      pastedFile,
      "paste"
    );
  }

  function inputDate(
    value?: string
  ) {
    if (!value) return "";

    const date =
      new Date(value);

    if (
      Number.isNaN(
        date.getTime()
      )
    ) {
      return "";
    }

    return date
      .toISOString()
      .slice(0, 10);
  }

  function displayDate(
    value?: string
  ) {
    if (!value) return "-";

    return new Date(
      value
    ).toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
      }
    );
  }

  function displayDateTime(
    value?: string
  ) {
    if (!value) return "-";

    return new Date(
      value
    ).toLocaleString(
      "en-IN",
      {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      }
    );
  }

  function fileSize(
    bytes?: number
  ) {
    const size =
      Number(bytes || 0);

    if (
      size <
      1024 * 1024
    ) {
      return `${(
        size / 1024
      ).toFixed(0)} KB`;
    }

    return `${(
      size /
      1024 /
      1024
    ).toFixed(2)} MB`;
  }

  async function load(
    id =
      selectedEmployeeId
  ) {
    if (
      manager &&
      !id
    ) {
      setEmployee(null);
      setReports([]);
      return;
    }

    setLoading(true);
    setMsg("");

    try {
      const url =
        manager
          ? `/api/employee-reports?employeeId=${encodeURIComponent(
              id
            )}`
          : "/api/employee-reports";

      const data =
        await api(url);

      setEmployee(
        data.employee ||
          null
      );

      setReports(
        data.reports ||
          []
      );

      if (!manager) {
        onReportingChanged?.(
          Boolean(
            data.employee
              ?.reportingRequired
          )
        );
      }
    } catch (
      error: any
    ) {
      setMsg(
        error.message
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!manager) {
      load(session.id);
    }
  }, [session.id]);

  async function toggleReporting(
    value: boolean
  ) {
    if (
      !selectedEmployeeId
    ) {
      return;
    }

    setSaving(true);

    try {
      const data =
        await api(
          "/api/employee-reports",
          {
            method: "PATCH",

            headers: {
              "Content-Type":
                "application/json"
            },

            body:
              JSON.stringify({
                employeeId:
                  selectedEmployeeId,

                reportingRequired:
                  value
              })
          }
        );

      setEmployee(
        (current: any) => ({
          ...(current || {}),
          reportingRequired:
            data.employee
              .reportingRequired
        })
      );

      showToast(
        value
          ? "Reporting enabled."
          : "Reporting disabled.",
        "success"
      );
    } catch (
      error: any
    ) {
      setMsg(
        error.message
      );
    } finally {
      setSaving(false);
    }
  }

  async function upload(
    event:
      React.FormEvent
  ) {
    event.preventDefault();

    if (
      !selectedEmployeeId
    ) {
      setMsg(
        "Select employee."
      );
      return;
    }

    if (
      !form.title.trim()
    ) {
      setMsg(
        "Report title is required."
      );
      return;
    }

    if (
      !form.fromDate ||
      !form.toDate
    ) {
      setMsg(
        "From Date and To Date are required."
      );
      return;
    }

    if (
      form.toDate <
      form.fromDate
    ) {
      setMsg(
        "To Date cannot be before From Date."
      );
      return;
    }

    if (!file) {
      setMsg(
        "Select report file."
      );
      return;
    }

    setSaving(true);
    setMsg("");

    try {
      const data =
        new FormData();

      data.append(
        "employeeId",
        selectedEmployeeId
      );

      data.append(
        "title",
        form.title
      );

      data.append(
        "fromDate",
        form.fromDate
      );

      data.append(
        "toDate",
        form.toDate
      );

      data.append(
        "file",
        file
      );

      await api(
        "/api/employee-reports",
        {
          method: "POST",
          body: data
        }
      );

      setForm({
        title: "",
        fromDate: "",
        toDate: ""
      });

      setFile(null);

      if (
        fileRef.current
      ) {
        fileRef.current.value =
          "";
      }

      showToast(
        "Report uploaded successfully.",
        "success"
      );

      await load(
        selectedEmployeeId
      );
    } catch (
      error: any
    ) {
      setMsg(
        error.message
      );
    } finally {
      setSaving(false);
    }
  }

  function startEdit(
    report: any
  ) {
    setEditing(report);

    setEditForm({
      title:
        report.title ||
        "",

      fromDate:
        inputDate(
          report.fromDate
        ),

      toDate:
        inputDate(
          report.toDate
        )
    });

    setReplacementFile(
      null
    );

    if (
      replaceFileRef.current
    ) {
      replaceFileRef.current.value =
        "";
    }
  }

  async function saveEdit() {
    if (!editing) return;

    if (
      !editForm.title.trim()
    ) {
      setMsg(
        "Report title is required."
      );
      return;
    }

    if (
      !editForm.fromDate ||
      !editForm.toDate
    ) {
      setMsg(
        "Report dates are required."
      );
      return;
    }

    setSaving(true);

    try {
      const data =
        new FormData();

      data.append(
        "title",
        editForm.title
      );

      data.append(
        "fromDate",
        editForm.fromDate
      );

      data.append(
        "toDate",
        editForm.toDate
      );

      if (
        replacementFile
      ) {
        data.append(
          "file",
          replacementFile
        );
      }

      await api(
        `/api/employee-reports/${editing.id}`,
        {
          method: "PATCH",
          body: data
        }
      );

      setEditing(null);
      setReplacementFile(
        null
      );

      showToast(
        "Report updated successfully.",
        "success"
      );

      await load(
        selectedEmployeeId
      );
    } catch (
      error: any
    ) {
      setMsg(
        error.message
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteReport(
    report: any
  ) {
    const confirmed =
      await requestConfirm(
        "Delete Report",
        `Delete "${report.title}" permanently?`,
        "Delete"
      );

    if (!confirmed) return;

    setSaving(true);

    try {
      await api(
        `/api/employee-reports/${report.id}`,
        {
          method: "DELETE"
        }
      );

      showToast(
        "Report deleted.",
        "success"
      );

      await load(
        selectedEmployeeId
      );
    } catch (
      error: any
    ) {
      setMsg(
        error.message
      );
    } finally {
      setSaving(false);
    }
  }

  const employeeOptions =
    employees
      .filter(
        e =>
          e.role !==
          "ADMIN"
      )
      .filter(e => {
        const q =
          search
            .trim()
            .toLowerCase();

        if (!q)
          return true;

        return `${e.employeeCode || ""} ${e.name} ${e.mobile} ${e.designation || ""} ${e.department || ""}`
          .toLowerCase()
          .includes(q);
      });

  return (
    <section className="panel reporting-page">
      {viewingReport && <EmployeeReportViewer report={viewingReport} onClose={() => setViewingReport(null)} />}

      <div className="reporting-head">

        <div>
          <h1>
            {manager
              ? "Reporting Management"
              : "My Reports"}
          </h1>

          <p className="hint">
            {manager
              ? "Upload and manage employee report files."
: "View and download your reports."}
          </p>
        </div>

        <button
          className="light"
          type="button"
          disabled={
            loading
          }
          onClick={() =>
            load(
              selectedEmployeeId
            )
          }
        >
          Refresh
        </button>

      </div>

      {manager && (
        <>

          <div className="reporting-employee-selector">

            <label>
              Search Employee
            </label>

            <input
              placeholder="Employee ID, name, mobile..."
              value={search}
              onChange={
                event =>
                  setSearch(
                    event.target
                      .value
                  )
              }
            />

            <label>
              Select Employee
            </label>

            <select
              value={
                selectedEmployeeId
              }
              onChange={
                async event => {
                  const id =
                    event.target
                      .value;

                  setSelectedEmployeeId(
                    id
                  );

                  setEmployee(
                    null
                  );

                  setReports(
                    []
                  );

                  if (id) {
                    await load(id);
                  }
                }
              }
            >
              <option value="">
                Select employee
              </option>

              {employeeOptions.map(
                item => (
                  <option
                    key={
                      item.id
                    }
                    value={
                      item.id
                    }
                  >
                    {item.employeeCode
                      ? `${item.employeeCode} - `
                      : ""}
                    {item.name}
                  </option>
                )
              )}

            </select>

          </div>

          {employee && (
            <div className="reporting-status-card">

              <div>
                <b>
                  {employee.name}
                </b>

                <span>
                  ID:{" "}
                  {employee.employeeCode ||
                    "-"}
                  {employee.designation
                    ? ` · ${employee.designation}`
                    : ""}
                </span>
              </div>

              <label className="reporting-toggle">

                <input
                  type="checkbox"
                  checked={
                    Boolean(
                      employee.reportingRequired
                    )
                  }
                  disabled={
                    saving ||
                    !canManage
                  }
                  onChange={
                    event =>
                      toggleReporting(
                        event.target
                          .checked
                      )
                  }
                />

                <span>
                  Reporting Required
                </span>

                <b>
                  {employee.reportingRequired
                    ? "YES"
                    : "NO"}
                </b>

              </label>

            </div>
          )}

          {employee &&
            canManage && (
              <form
                className="report-upload-form"
                onSubmit={
                  upload
                }
              >

                <h2>
                  Upload New Report
                </h2>

                <div>
                  <label>
                    Report Title
                  </label>

                  <input
                    placeholder="e.g. KRA / KPI Report"
                    value={
                      form.title
                    }
                    onChange={
                      event =>
                        setForm({
                          ...form,
                          title:
                            event
                              .target
                              .value
                        })
                    }
                  />
                </div>

                <div>
                  <label>
                    From Date
                  </label>

                  <input
                    type="date"
                    value={
                      form.fromDate
                    }
                    onChange={
                      event =>
                        setForm({
                          ...form,
                          fromDate:
                            event
                              .target
                              .value
                        })
                    }
                  />
                </div>

                <div>
                  <label>
                    To Date
                  </label>

                  <input
                    type="date"
                    min={
                      form.fromDate ||
                      undefined
                    }
                    value={
                      form.toDate
                    }
                    onChange={
                      event =>
                        setForm({
                          ...form,
                          toDate:
                            event
                              .target
                              .value
                        })
                    }
                  />
                </div>

                <div>
                  <label>
  Report File
</label>

                  <input
                    ref={
                      fileRef
                    }
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,image/webp,.pdf,.jpg,.jpeg,.png,.webp"
                    onChange={
                      event =>
                        attachReportFile(
                          event
                            .target
                            .files?.[0] ||
                            null,
                          "upload"
                        )
                    }
                  />

                  <div
                    ref={pasteZoneRef}
                    className="report-paste-zone"
                    tabIndex={0}
                    role="button"
                    aria-label="Paste report file"
                    onClick={() =>
                      pasteZoneRef.current?.focus()
                    }
                    onPaste={handleReportPaste}
                  >
                    <b>Paste Report File</b>
                    <span>
                      Copy PDF/image from your folder, click here and press Ctrl+V
                    </span>
                    {file && (
                      <small>
                        Attached: {file.name}
                      </small>
                    )}
                  </div>

                  <small className="hint">
                   Upload or paste PDF, JPG, JPEG, PNG or WEBP · Maximum 4 MB.
                  </small>
                </div>

                <button
                  className="primary"
                  disabled={
                    saving
                  }
                >
                  {saving
                    ? "Uploading..."
                    : "Upload Report"}
                </button>

              </form>
            )}

        </>
      )}

      {msg && (
        <div className="msg warn">
          {msg}
        </div>
      )}

      {loading ? (
        <FourDotsLoader label="Loading reports..." />
      ) : reports.length ? (
        <div className="report-list">

          {reports.map(
            report => (
              <article
                className="report-card"
                key={
                  report.id
                }
              >

                <div className="report-pdf-icon">
  {String(
    report.fileType || ""
  ).startsWith("image/")
    ? "IMG"
    : "PDF"}
</div>

                <div className="report-card-main">

                  <h3>
                    {report.title}
                  </h3>

                  <b className="report-period">
                    {displayDate(
                      report.fromDate
                    )}
                    {" to "}
                    {displayDate(
                      report.toDate
                    )}
                  </b>

                  <span>
                    {report.fileName}
                    {" · "}
                    {fileSize(
                      report.fileSize
                    )}
                  </span>

                  <small>
                    Uploaded:{" "}
                    {displayDateTime(
                      report.createdAt
                    )}

                    {report.uploadedBy
                      ?.name
                      ? ` · By ${report.uploadedBy.name}`
                      : ""}
                  </small>

                </div>

                <div className="report-card-actions">

                  <button
                    className="light button-link"
                    type="button"
                    onClick={() => setViewingReport({ id: report.id, title: report.title })}
                  >
                    View
                  </button>

                  <a
                    className="light button-link"
                    href={`/api/employee-reports/${report.id}/file?download=1`}
                  >
                    Download
                  </a>

                  {manager &&
                    canManage && (
                      <>
                        <button
                          className="light"
                          type="button"
                          onClick={() =>
                            startEdit(
                              report
                            )
                          }
                        >
                          Edit / Replace
                        </button>

                        <button
                          className="danger-btn"
                          type="button"
                          onClick={() =>
                            deleteReport(
                              report
                            )
                          }
                        >
                          Delete
                        </button>
                      </>
                    )}

                </div>

              </article>
            )
          )}

        </div>
      ) : (
        <div className="empty-state">
          No reports uploaded yet.
        </div>
      )}

      {editing && (
        <div
          className="modal"
          onMouseDown={() =>
            setEditing(
              null
            )
          }
        >

          <div
            className="modal-box reporting-edit-modal"
            onMouseDown={
              event =>
                event.stopPropagation()
            }
          >

            <button
              className="close"
              type="button"
              onClick={() =>
                setEditing(
                  null
                )
              }
            >
              ×
            </button>

            <h2>
              Edit / Replace Report
            </h2>

            <label>
              Report Title
            </label>

            <input
              value={
                editForm.title
              }
              onChange={
                event =>
                  setEditForm({
                    ...editForm,
                    title:
                      event.target
                        .value
                  })
              }
            />

            <label>
              From Date
            </label>

            <input
              type="date"
              value={
                editForm.fromDate
              }
              onChange={
                event =>
                  setEditForm({
                    ...editForm,
                    fromDate:
                      event.target
                        .value
                  })
              }
            />

            <label>
              To Date
            </label>

            <input
              type="date"
              min={
                editForm.fromDate ||
                undefined
              }
              value={
                editForm.toDate
              }
              onChange={
                event =>
                  setEditForm({
                    ...editForm,
                    toDate:
                      event.target
                        .value
                  })
              }
            />

            <label>
              Replace Report File
            </label>

            <input
              ref={
                replaceFileRef
              }
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp,.pdf,.jpg,.jpeg,.png,.webp"
              onChange={
                event =>
                  setReplacementFile(
                    event.target
                      .files?.[0] ||
                      null
                  )
              }
            />

            <small className="hint">
  PDF, JPG, JPEG, PNG or WEBP · Maximum 4 MB.
  Leave blank if only title or dates need updating.
</small>

            <div className="report-edit-actions">

              <button
                className="light"
                type="button"
                onClick={() =>
                  setEditing(
                    null
                  )
                }
              >
                Cancel
              </button>

              <button
                className="primary"
                type="button"
                disabled={
                  saving
                }
                onClick={
                  saveEdit
                }
              >
                {saving
                  ? "Saving..."
                  : "Save Changes"}
              </button>

            </div>

          </div>

        </div>
      )}

    </section>
  );
}

function EmployeeNotes({
  employee,
  viewer
}: {
  employee: User;
  viewer: User;
}) {
  const [notes, setNotes] =
    useState<any[]>([]);

  const [noteText, setNoteText] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [msg, setMsg] =
    useState("");

  const isAdminOrHr =
    viewer.role === "ADMIN" ||
    viewer.role === "HR";

  const isFloorManager =
    viewer.role === "EMPLOYEE" &&
    Boolean(viewer.isFloorManager);

  const sameFloor =
    Boolean(viewer.floor) &&
    viewer.floor === employee.floor;

  const canAdd =
    isAdminOrHr ||
    (isFloorManager && sameFloor);

  const canDelete =
    isAdminOrHr;

  async function loadNotes() {
    setLoading(true);
    setMsg("");

    try {
      const data = await api(
        `/api/employee-notes?employeeId=${encodeURIComponent(
          employee.id
        )}`
      );

      setNotes(
        data.notes || []
      );
    } catch (e: any) {
      setNotes([]);
      setMsg(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNotes();
  }, [employee.id]);

  async function addNote(
    event: React.FormEvent
  ) {
    event.preventDefault();

    const cleanNote =
      noteText.trim();

    if (!cleanNote) {
      setMsg(
        "Write a note first."
      );
      return;
    }

    setSaving(true);
    setMsg("");

    try {
      await api(
        "/api/employee-notes",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json"
          },

          body:
            JSON.stringify({
              employeeId:
                employee.id,
              note: cleanNote
            })
        }
      );

      setNoteText("");

      showToast(
        "Employee note added.",
        "success"
      );

      await loadNotes();
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteNote(
    note: any
  ) {
    const confirmed =
      await requestConfirm(
        "Delete Employee Note",
        "Delete this employee note permanently?",
        "Delete"
      );

    if (!confirmed) return;

    setSaving(true);

    try {
      await api(
        `/api/employee-notes?id=${encodeURIComponent(
          note.id
        )}`,
        {
          method: "DELETE"
        }
      );

      showToast(
        "Employee note deleted.",
        "success"
      );

      await loadNotes();
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setSaving(false);
    }
  }

  function noteDate(
    value?: string
  ) {
    if (!value) return "-";

    return new Date(
      value
    ).toLocaleString(
      "en-IN",
      {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      }
    );
  }

  if (!loading && !canAdd && notes.length === 0 && !msg) {
    return null;
  }

  return (
    <div className="employee-notes-section">

      <div className="employee-notes-head">

        <div>
          <h2>
            Employee Notes
          </h2>

          <p className="hint">
            Work observations and remarks.
          </p>
        </div>

        <span className="pill">
          {notes.length} Note
          {notes.length === 1
            ? ""
            : "s"}
        </span>

      </div>

      {canAdd && (
        <form
          className="employee-note-form"
          onSubmit={addNote}
        >

          <label>
            Add Note
          </label>

          <textarea
            rows={3}
            maxLength={3000}
            placeholder={
              isFloorManager &&
              !isAdminOrHr
                ? "Write note for your floor employee..."
                : "Write employee note..."
            }
            value={noteText}
            onChange={e =>
              setNoteText(
                e.target.value
              )
            }
          />

          <div className="employee-note-form-actions">

            <small className="hint">
              Once submitted by a Floor Manager, the note cannot be edited or deleted by the Floor Manager.
            </small>

            <button
              className="primary"
              type="submit"
              disabled={
                saving ||
                !noteText.trim()
              }
            >
              {saving
                ? "Saving..."
                : "Submit Note"}
            </button>

          </div>

        </form>
      )}

      {msg && (
        <div className="msg warn">
          {msg}
        </div>
      )}

      {loading ? (
        <FourDotsLoader label="Loading notes..." />
      ) : notes.length ? (

        <div className="employee-note-list">

          {notes.map(note => (

            <article
              className="employee-note-card"
              key={note.id}
            >

              <div className="employee-note-meta">

                <div>
                  <b>
                    {note.createdByName ||
                      note.createdBy?.name ||
                      "-"}
                  </b>

                  <span>
                    {note.createdByRole ===
                    "ADMIN"
                      ? "Admin"
                      : note.createdByRole ===
                        "HR"
                      ? "HR"
                      : "Manager / Head"}
                  </span>
                </div>

                <time>
                  {noteDate(
                    note.createdAt
                  )}
                </time>

              </div>

              <p>
                {note.note}
              </p>

              {canDelete && (
                <div className="employee-note-actions">

                  <button
                    className="danger-btn small"
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      deleteNote(note)
                    }
                  >
                    Delete
                  </button>

                </div>
              )}

            </article>

          ))}

        </div>

      ) : (
        <div className="empty-state">
          No notes added yet.
        </div>
      )}

    </div>
  );
}



function TeamCurrentFyLeave({ employeeId }: { employeeId: string }) {
  const [info, setInfo] = useState<LeaveInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    api(`/api/employees/${employeeId}/leaves`)
      .then(data => {
        if (!cancelled) setInfo(data);
      })
      .catch((e: any) => {
        if (!cancelled) setError(e.message || "Unable to load current FY leave.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [employeeId]);

  if (loading) return <FourDotsLoader label="Loading current FY leave..." />;
  if (error) return <div className="msg warn">{error}</div>;
  if (!info) return null;

  return (
    <div style={{ marginTop: 18 }}>
      <h2>Current FY Leave</h2>
      <p className="hint">
        Financial Year: <b>{info.balance.financialYear}</b>
        {" · "}Earned: <b>{info.balance.earned}</b>
        {" · "}Used: <b>{info.balance.used}</b>
        {" · "}Current Balance: <b>{info.balance.currentBalance}</b>
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Month</th>
              <th>Earned</th>
              <th>Used</th>
              <th>Balance</th>
            </tr>
          </thead>
          <tbody>
            {info.balance.rows.map(row => (
              <tr key={row.monthYear}>
                <td>{row.monthYear}</td>
                <td>{row.earned}</td>
                <td>{row.used}</td>
                <td>{row.balance}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FloorTeamPanel({
  session
}: {
  session: User;
}) {
  const [employees, setEmployees] = useState<User[]>([]);
const [floor, setFloor] = useState("");
const [branch, setBranch] = useState("");
const [department, setDepartment] = useState("");
const [managerScope, setManagerScope] = useState("");
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [selectedEmployee, setSelectedEmployee] =
    useState<User | null>(null);

  async function load() {
    setLoading(true);
    setMsg("");

    try {
      const data = await api("/api/floor-team");

      setEmployees(data.employees || []);
setFloor(data.floor || "");
setBranch(data.branch || "");
setDepartment(data.department || "");
setManagerScope(data.managerScope || "");
    } catch (e: any) {
      setEmployees([]);
      setMsg(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [session.id]);

  useEffect(() => {
    if (!selectedEmployee) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedEmployee(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedEmployee]);

  return (
    <section className="panel floor-team-panel">
      <div className="floor-team-head">
        <div>
         <h1>My Team</h1>

<p className="hint">
  {managerScope === "FLOOR" && (
    <>
      Branch: <b>{branch || "-"}</b>
      {" · "}
      Floor: <b>{floor || "-"}</b>
    </>
  )}

  {managerScope === "BRANCH" && (
    <>
      Branch: <b>{branch || "-"}</b>
      {" · "}
      Scope: <b>Whole Branch</b>
    </>
  )}

  {managerScope === "DEPARTMENT" && (
    <>
      Department: <b>{department || "-"}</b>
      {" · "}
      Scope: <b>Department / Function</b>
    </>
  )}
</p>
        </div>

        <button
          className="light"
          type="button"
          onClick={load}
          disabled={loading}
        >
          Refresh
        </button>
      </div>

      {msg && <div className="msg warn">{msg}</div>}

      {loading ? (
        <FourDotsLoader label="Loading floor team..." />
      ) : employees.length ? (
        <>
          <div className="table-wrap floor-team-table">
            <table>
              <thead>
                <tr>
                  <th>Employee ID</th>
                  <th>Name</th>
                  <th>Mobile</th>
                  <th>Designation</th>
                  <th>Department</th>
                  <th>Branch</th>
                  <th>Floor</th>
                  <th>Status</th>
                  <th>View</th>
                </tr>
              </thead>

              <tbody>
                {employees.map(employee => (
                  <tr key={employee.id}>
                    <td>
                      {employee.employeeCode || "-"}
                    </td>

                    <td>
                      <b>{employee.name}</b>
                    </td>

                    <td>{employee.mobile || "-"}</td>

                    <td>
                      {employee.designation || "-"}
                    </td>

                    <td>
                      {employee.department || "-"}
                    </td>

                    <td>
                      {employee.branch || "-"}
                    </td>

                    <td>
                      {employee.floor || "-"}
                    </td>

                    <td>
                      <span
                        className={
                          employee.status === "ACTIVE"
                            ? "pill ok"
                            : "pill danger"
                        }
                      >
                        {employee.status || "-"}
                      </span>
                    </td>

                    <td>
                      <button
                        className="light"
                        type="button"
                        onClick={() =>
                          setSelectedEmployee(employee)
                        }
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="employee-mobile-list floor-team-mobile-list">
            {employees.map(employee => (
              <div
                className="employee-mobile-card"
                key={`floor-${employee.id}`}
              >
                {avatar(employee)}

                <div className="employee-mobile-main">
                  <b>{employee.name}</b>

                  <span>
                    ID: {employee.employeeCode || "-"}
                    {employee.designation
                      ? ` · ${employee.designation}`
                      : ""}
                  </span>

                  <small>
                    {employee.department || "-"}
                    {employee.branch
                      ? ` · ${employee.branch}`
                      : ""}
                  </small>
                </div>

                <span
                  className={
                    employee.status === "ACTIVE"
                      ? "pill ok"
                      : "pill danger"
                  }
                >
                  {employee.status}
                </span>

                <div className="employee-mobile-actions">
                  <button
                    className="light"
                    type="button"
                    onClick={() =>
                      setSelectedEmployee(employee)
                    }
                  >
                    View
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="empty-state">
          No employees found on your floor.
        </div>
      )}

      {selectedEmployee && (
        <div
          className="modal floor-team-detail-modal"
          onMouseDown={() =>
            setSelectedEmployee(null)
          }
        >
          <div
            className="modal-box"
            onMouseDown={e =>
              e.stopPropagation()
            }
          >
            <button
              className="close"
              type="button"
              onClick={() =>
                setSelectedEmployee(null)
              }
            >
              ×
            </button>

            <div className="profile-head">
              {avatar(selectedEmployee, true)}

              <div>
                <h1>
                  {selectedEmployee.name}
                </h1>

                <p>
                  {selectedEmployee.designation || "-"}
                  {" | "}
                  {selectedEmployee.department || "-"}
                </p>
              </div>
            </div>

            <div className="profile-grid">
              <Info
                label="Employee ID"
                value={
                  selectedEmployee.employeeCode || "-"
                }
              />

              <Info
                label="Mobile"
                value={selectedEmployee.mobile}
              />

              <Info
                label="Designation"
                value={
                  selectedEmployee.designation
                }
              />

              <Info
                label="Department"
                value={
                  selectedEmployee.department
                }
              />

              <Info
                label="Branch"
                value={
                  selectedEmployee.branch || "-"
                }
              />

              <Info
                label="Floor"
                value={
                  selectedEmployee.floor || "-"
                }
              />

              <Info
                label="Status"
                value={
                  selectedEmployee.status || "-"
                }
              />
            </div>
<TeamCurrentFyLeave employeeId={selectedEmployee.id} />
<EmployeeNotes
  employee={selectedEmployee}
  viewer={session}
/>
          </div>
        </div>
      )}
    </section>
  );
}




function OfficialDutyPanel({ session }: { session: User }) {
  const [requests, setRequests] = useState<any[]>([]);
  const [approvers, setApprovers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ purpose: "", sentByType: "SENIOR", sentById: "", ownerName: "", expectedStartAt: "", expectedReturnAt: "" });
  const [locations, setLocations] = useState([{ name: "", addressText: "" }]);
  const [filter, setFilter] = useState<"ALL" | "MINE" | "ACTION">(session.role === "EMPLOYEE" ? "MINE" : "ALL");
  const [showRequestForm, setShowRequestForm] = useState(false);

  const isHr = session.role === "ADMIN" || session.role === "HR";
  const hrApprovers = approvers.filter((person: any) => person.role === "HR");
  const seniorApprovers = approvers.filter((person: any) => person.role === "EMPLOYEE");

  async function load() {
    setLoading(true);
    try {
      const data = await api("/api/official-duty");
      setRequests(data.requests || []);
      setApprovers((data.approvers || []).filter((x: any) => x.id !== session.id));
    } catch (e: any) {
      showToast(e.message || "Unable to load Official Duty requests.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!showRequestForm) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowRequestForm(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showRequestForm]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await api("/api/official-duty", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, locations })
      });
      setForm({ purpose: "", sentByType: "SENIOR", sentById: "", ownerName: "", expectedStartAt: "", expectedReturnAt: "" });
      setLocations([{ name: "", addressText: "" }]);
      showToast(form.sentByType === "SENIOR" ? "Official Duty request submitted for senior approval." : "Official Duty request submitted for HR approval.", "success");
      await load();
      setShowRequestForm(false);
      setFilter("MINE");
    } catch (e: any) {
      showToast(e.message || "Unable to submit request.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function decide(id: string, action: string, needsReason = false) {
    let reason = "";
    if (needsReason) {
      reason = window.prompt("Enter rejection reason:")?.trim() || "";
      if (!reason) return;
    }
    try {
      await api("/api/official-duty", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action, reason })
      });
      showToast("Official Duty request updated.", "success");
      await load();
    } catch (e: any) {
      showToast(e.message || "Unable to update request.", "error");
    }
  }

  function captureLocation() {
    return new Promise<GeolocationPosition>((resolve, reject) => {
      if (!navigator.geolocation) return reject(new Error("Location is not supported on this device/browser."));
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0
      });
    });
  }

  async function recordEvent(requestId: string, eventType: string, locationId?: string) {
    if (saving) return;
    setSaving(true);
    try {
      const position = await captureLocation();
      const { latitude, longitude, accuracy } = position.coords;
      await api("/api/official-duty", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: requestId,
          action: "LOCATION_EVENT",
          eventType,
          locationId: locationId || null,
          latitude,
          longitude,
          accuracyMeters: accuracy
        })
      });
      showToast("Exact GPS location and time recorded.", "success");
      await load();
    } catch (e: any) {
      const message = e?.code === 1
        ? "Location permission is required to record Official Duty movement."
        : e?.message || "Unable to capture location.";
      showToast(message, "error");
    } finally {
      setSaving(false);
    }
  }

  function eventLabel(type: string) {
    if (type === "LEFT_OFFICE") return "Left Office";
    if (type === "REACHED_LOCATION") return "Reached Location";
    if (type === "LEFT_LOCATION") return "Left Location";
    if (type === "RETURNED_OFFICE") return "Reached Office";
    return type;
  }

  function statusLabel(value: string) {
    return String(value || "").replaceAll("_", " ");
  }

  function nextMovementButton(request: any) {
    if (request.requesterId !== session.id || !["APPROVED", "IN_PROGRESS"].includes(request.status)) return null;
    const events = request.events || [];
    const has = (type: string, locId?: string) => events.some((event: any) => event.eventType === type && (!locId || event.locationId === locId));
    if (!has("LEFT_OFFICE")) {
      return <button className="primary compact" type="button" disabled={saving} onClick={() => recordEvent(request.id, "LEFT_OFFICE")}>⌖ Left Office</button>;
    }
    for (const location of request.locations || []) {
      if (!has("REACHED_LOCATION", location.id)) {
        return <button className="primary compact" type="button" disabled={saving} onClick={() => recordEvent(request.id, "REACHED_LOCATION", location.id)}>⌖ Reached: {location.name}</button>;
      }
      if (!has("LEFT_LOCATION", location.id)) {
        return <button className="primary compact" type="button" disabled={saving} onClick={() => recordEvent(request.id, "LEFT_LOCATION", location.id)}>⌖ Left: {location.name}</button>;
      }
    }
    if (!has("RETURNED_OFFICE")) {
      return <button className="primary compact" type="button" disabled={saving} onClick={() => recordEvent(request.id, "RETURNED_OFFICE")}>⌖ Reached Office</button>;
    }
    return null;
  }

  const visible = requests.filter(request => {
    if (filter === "MINE") return request.requesterId === session.id;
    if (filter === "ACTION") {
      const senderAction = request.approvalMode === "TWO_STEP" && request.sentById === session.id && request.senderStatus === "PENDING";
      const hrReady = request.hrStatus === "PENDING" && (request.approvalMode === "ONE_STEP" || request.senderStatus === "APPROVED");
      const hrAction = isHr && hrReady && (request.sentByType !== "HR" || session.role === "ADMIN" || request.sentById === session.id);
      return senderAction || hrAction;
    }
    return true;
  });

  return <section className="panel official-duty-panel">
    <div className="official-duty-title-row">
      <div><h1>Official Duty</h1></div>
    </div>

    {session.role === "EMPLOYEE" && showRequestForm && <div className="modal" onMouseDown={() => setShowRequestForm(false)}>
      <div className="modal-box wide official-duty-request-modal" onMouseDown={event => event.stopPropagation()}>
        <button className="close" type="button" onClick={() => setShowRequestForm(false)}>×</button>
        <form className="official-duty-form" onSubmit={submit}>
      <div className="official-duty-form-head">
        <div><h2>New Official Duty Request</h2></div>
      </div>
      <div className="official-duty-grid">
        <label className="span-2">Work Purpose<textarea value={form.purpose} onChange={e => setForm({ ...form, purpose: e.target.value })} placeholder="Why are you being sent outside office?" required /></label>
        <label>Sent By Type
          <select value={form.sentByType} onChange={e => setForm({ ...form, sentByType: e.target.value, sentById: "", ownerName: "" })}>
            <option value="SENIOR">Senior - Team Head / Floor Manager</option>
            <option value="HR">HR</option>
            <option value="OWNER">Management</option>
          </select>
        </label>
        {form.sentByType === "OWNER" ? <label>Management Name<input value={form.ownerName} onChange={e => setForm({ ...form, ownerName: e.target.value })} placeholder="Enter management name" required /></label> : <label>{form.sentByType === "HR" ? "Select HR" : "Select Senior"}
          <select value={form.sentById} onChange={e => setForm({ ...form, sentById: e.target.value })} required>
            <option value="">{form.sentByType === "HR" ? "Select HR" : "Select Team Head / Floor Manager"}</option>
            {(form.sentByType === "HR" ? hrApprovers : seniorApprovers).map((person: any) => <option key={person.id} value={person.id}>{person.name}{person.designation ? ` - ${person.designation}` : ""}</option>)}
          </select>
        </label>}
        <label>Expected Departure<input type="datetime-local" value={form.expectedStartAt} onChange={e => setForm({ ...form, expectedStartAt: e.target.value })} /></label>
        <label>Expected Return<input type="datetime-local" value={form.expectedReturnAt} onChange={e => setForm({ ...form, expectedReturnAt: e.target.value })} /></label>
      </div>
      <div className="official-duty-locations">
        <div className="official-duty-subhead"><b>Work Locations</b></div>
        {locations.map((location, index) => <div className="official-duty-location-edit" key={index}>
          <input value={location.name} onChange={e => setLocations(current => current.map((x, i) => i === index ? { ...x, name: e.target.value } : x))} placeholder={`Location ${index + 1} name`} required />
          <input value={location.addressText} onChange={e => setLocations(current => current.map((x, i) => i === index ? { ...x, addressText: e.target.value } : x))} placeholder="Address / landmark (optional)" />
          {locations.length > 1 && <button type="button" className="secondary compact" onClick={() => setLocations(current => current.filter((_, i) => i !== index))}>×</button>}
        </div>)}
        {locations.length < 3 && <button className="secondary compact" type="button" onClick={() => setLocations(current => [...current, { name: "", addressText: "" }])}>+ Add Location</button>}
      </div>
          <button className="primary official-duty-submit" type="submit" disabled={saving}>{saving ? "Submitting..." : "Submit Official Duty Request"}</button>
        </form>
      </div>
    </div>}

    <div className="official-duty-toolbar">
      {session.role === "EMPLOYEE" && <button className="primary compact" type="button" onClick={() => setShowRequestForm(true)}>+ New Request</button>}
      <button className={filter === "MINE" ? "primary compact" : "secondary compact"} onClick={() => setFilter("MINE")}>My Requests</button>
      <button className={filter === "ACTION" ? "primary compact" : "secondary compact"} onClick={() => setFilter("ACTION")}>Approval Required</button>
      {session.role !== "EMPLOYEE" && <button className={filter === "ALL" ? "primary compact" : "secondary compact"} onClick={() => setFilter("ALL")}>All Visible</button>}
      <button className="secondary compact" onClick={load}>↻ Refresh</button>
    </div>

    {loading ? <FourDotsLoader label="Loading Official Duty requests..." /> : visible.length === 0 ? <div className="empty-state">No Official Duty request found.</div> : <div className="official-duty-list">
      {visible.map(request => <article className="official-duty-card" key={request.id}>
        <div className="official-duty-card-head">
          <div><h3>{request.requester?.name}</h3><p>{request.requester?.designation || "Employee"} · {request.requester?.department || "-"}</p></div>
          <span className={`duty-status duty-${String(request.status || "").toLowerCase()}`}>{statusLabel(request.status)}</span>
        </div>
        <div className="official-duty-meta">
          <div><small>Work Purpose</small><b>{request.purpose}</b></div>
          <div><small>Sent By</small><b>{request.sentByType === "OWNER" ? `Management - ${request.ownerName || "-"}` : request.sentBy?.name || "-"}</b></div>
          <div><small>Approval Flow</small><b>{request.approvalMode === "ONE_STEP" ? "1-Step" : "2-Step"}</b></div>
          <div><small>Senior Approval</small><b>{request.approvalMode === "ONE_STEP" ? "Not Required" : statusLabel(request.senderStatus)}</b></div>
          <div><small>HR Approval</small><b>{statusLabel(request.hrStatus)}</b></div>
          <div><small>Expected Departure</small><b>{request.expectedStartAt ? new Date(request.expectedStartAt).toLocaleString("en-IN") : "-"}</b></div>
          <div><small>Expected Return</small><b>{request.expectedReturnAt ? new Date(request.expectedReturnAt).toLocaleString("en-IN") : "-"}</b></div>
        </div>

        <div className="official-duty-destinations">
          {(request.locations || []).map((location: any) => <div key={location.id}><b>{location.sequence}. {location.name}</b><span>{location.addressText || "Address not entered"}</span></div>)}
        </div>

        {request.senderStatus === "REJECTED" && <div className="msg error">Sender rejection: {request.senderRejectionReason}</div>}
        {request.hrStatus === "REJECTED" && <div className="msg error">HR rejection: {request.hrRejectionReason}</div>}

        <div className="official-duty-actions">
          {request.approvalMode === "TWO_STEP" && request.sentById === session.id && request.senderStatus === "PENDING" && <>
            <button className="primary compact" onClick={() => decide(request.id, "SENDER_APPROVE")}>Approve as Sender</button>
            <button className="danger compact" onClick={() => decide(request.id, "SENDER_REJECT", true)}>Reject</button>
          </>}
          {isHr && request.hrStatus === "PENDING" && (request.approvalMode === "ONE_STEP" || request.senderStatus === "APPROVED") && (request.sentByType !== "HR" || session.role === "ADMIN" || request.sentById === session.id) && <>
            <button className="primary compact" onClick={() => decide(request.id, "HR_APPROVE")}>{request.approvalMode === "ONE_STEP" ? "Approve & Activate" : "HR Approve"}</button>
            <button className="danger compact" onClick={() => decide(request.id, "HR_REJECT", true)}>HR Reject</button>
          </>}
          {nextMovementButton(request)}
        </div>

        {(request.events || []).length > 0 && <div className="official-duty-timeline">
          <h4>Movement Timeline</h4>
          {(request.events || []).map((event: any) => <div className="duty-event" key={event.id}>
            <span className="duty-event-dot">⌖</span>
            <div><b>{eventLabel(event.eventType)}{event.location?.name ? ` — ${event.location.name}` : ""}</b><small>{new Date(event.capturedAt).toLocaleString("en-IN")} · GPS accuracy {event.accuracyMeters ? `${Math.round(event.accuracyMeters)} m` : "-"}</small></div>
            <a href={`https://www.google.com/maps?q=${event.latitude},${event.longitude}`} target="_blank" rel="noreferrer">Open in Maps</a>
          </div>)}
        </div>}
      </article>)}
    </div>}
  </section>;
}

function HelpTickets({
  session,
  canManage: allowedToManage = false
}: {
  session: User;
  canManage?: boolean;
}) {
  const isManagerView =
  session.role === "ADMIN" ||
  session.role === "HR";

const canManage =
  session.role === "ADMIN" ||
  (session.role === "HR" && allowedToManage);

  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const [form, setForm] = useState({
    category: "GENERAL",
    subject: "",
    description: ""
  });

  const [editingTicket, setEditingTicket] = useState<any | null>(null);
  const [editStatus, setEditStatus] = useState("IN_PROGRESS");
  const [solution, setSolution] = useState("");
  const [msg, setMsg] = useState("");

  async function load(showLoader = false) {
  if (showLoader) {
    setLoading(true);
  }

  try {
    const data = await api("/api/help-tickets");
    setRows(data.tickets || []);
  } catch (error: any) {
    setMsg(error.message);
  } finally {
    if (showLoader) {
      setLoading(false);
    }
  }
}

useEffect(() => {
  load(true);
}, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();

    if (!form.subject.trim() || !form.description.trim()) {
      setMsg("Subject and ticket details are required.");
      return;
    }

    setSaving(true);
    setMsg("");

    try {
      const data = await api("/api/help-tickets", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(form)
      });

      setForm({
        category: "GENERAL",
        subject: "",
        description: ""
      });

      setMsg(`Ticket ${data.ticket.ticketNumber} raised successfully.`);
      showToast(`Ticket ${data.ticket.ticketNumber} raised successfully.`, "success");

      await load();
    } catch (error: any) {
      setMsg(error.message);
    } finally {
      setSaving(false);
    }
  }

  function openUpdate(row: any, status: string) {
    setEditingTicket(row);
    setEditStatus(status);
    setSolution(status === "RESOLVED" ? row.solution || "" : "");
  }

  async function updateTicket() {
    if (!editingTicket) return;

    if (editStatus === "RESOLVED" && !solution.trim()) {
      setMsg("Solution is required before resolving the ticket.");
      return;
    }

    setSaving(true);
    setMsg("");

    try {
      await api("/api/help-tickets", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          id: editingTicket.id,
          status: editStatus,
          solution
        })
      });

      setEditingTicket(null);
      setSolution("");

      showToast("Help ticket updated.", "success");

      await load();
    } catch (error: any) {
      setMsg(error.message);
    } finally {
      setSaving(false);
    }
  }

  function displayDateTime(value?: string) {
    if (!value) return "-";

    return new Date(value).toLocaleString("en-IN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  const filteredRows = rows.filter(row => {
    if (statusFilter !== "ALL" && row.status !== statusFilter) {
      return false;
    }

    const query = search.trim().toLowerCase();

    if (
      query &&
      !`${row.ticketNumber} ${row.subject} ${row.description} ${row.employee?.name || ""}`
        .toLowerCase()
        .includes(query)
    ) {
      return false;
    }

    return true;
  });

  return (
    <section className="panel help-ticket-panel">
      <div className="help-ticket-title">
        <div>
          <h1>Help Tickets</h1>
          <p className="hint">
            {canManage
              ? "View and manage employee help tickets."
              : "Raise a help request and track its status here."}
          </p>
        </div>

        {canManage && (
          <span className="help-open-count">
            {rows.filter(row => row.status !== "RESOLVED").length} Open
          </span>
        )}
      </div>

    {!isManagerView && (
        <form className="help-ticket-form" onSubmit={submit}>
          <div>
            <label>Category</label>

            <select
              value={form.category}
              onChange={event =>
                setForm({
                  ...form,
                  category: event.target.value
                })
              }
            >
              <option value="GENERAL">General</option>
              <option value="HR">HR</option>
              <option value="PAYROLL">Payroll</option>
              <option value="LEAVE">Leave</option>
              <option value="ATTENDANCE">Attendance</option>
              <option value="IT">IT / System</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div>
            <label>Subject</label>

            <input
              maxLength={150}
              placeholder="Enter ticket subject"
              value={form.subject}
              onChange={event =>
                setForm({
                  ...form,
                  subject: event.target.value
                })
              }
            />
          </div>

          <div className="help-description">
            <label>Details</label>

            <textarea
              rows={4}
              placeholder="Explain your issue"
              value={form.description}
              onChange={event =>
                setForm({
                  ...form,
                  description: event.target.value
                })
              }
            />
          </div>

          <button className="primary" disabled={saving}>
            {saving ? "Submitting..." : "Raise Ticket"}
          </button>
        </form>
      )}

      <div className="help-ticket-filters">
        <input
          placeholder={
            canManage
              ? "Search ticket no., employee, subject..."
              : "Search your tickets..."
          }
          value={search}
          onChange={event => setSearch(event.target.value)}
        />

        <select
          value={statusFilter}
          onChange={event => setStatusFilter(event.target.value)}
        >
          <option value="ALL">All Status</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
        </select>
      </div>

      {msg && <div className="msg warn">{msg}</div>}

      <div className="table-wrap help-ticket-table">
        <table>
          <thead>
            <tr>
              <th>Ticket No.</th>
              {isManagerView && <th>Employee</th>}
              <th>Category</th>
              <th>Subject</th>
              <th>Raised On</th>
              <th>Status</th>
              <th>Resolution</th>
              {canManage && <th>Action</th>}
            </tr>
          </thead>

          <tbody>
            {loading && (
              <tr>
                <td colSpan={isManagerView ? 8 : 7}>
                  <FourDotsLoader label="Loading help tickets…" />
                </td>
              </tr>
            )}

            {!loading && filteredRows.length === 0 && (
              <tr>
                <td colSpan={isManagerView ? 8 : 7}>
                  No help tickets found.
                </td>
              </tr>
            )}

            {!loading &&
              filteredRows.map(row => (
                <tr key={row.id}>
                  <td>
                    <b>{row.ticketNumber}</b>
                  </td>

                  {isManagerView && (
                    <td>
                      <b>{row.employee?.name || "-"}</b>

                      <small className="help-person-meta">
                        ID: {row.employee?.employeeCode || "-"}
                        {row.employee?.designation
                          ? ` · ${row.employee.designation}`
                          : ""}
                      </small>
                    </td>
                  )}

                  <td>{row.category || "-"}</td>

                  <td>
                    <b>{row.subject}</b>

                    <small className="help-description-text">
                      {row.description}
                    </small>
                  </td>

                  <td>{displayDateTime(row.createdAt)}</td>

                  <td>
                    <span
                      className={`help-status ${String(
                        row.status
                      ).toLowerCase()}`}
                    >
                      {row.status === "IN_PROGRESS"
                        ? "IN PROGRESS"
                        : row.status}
                    </span>
                  </td>

                  <td>
                    {row.status === "RESOLVED" ? (
                      <>
                        <b>{row.resolvedBy?.name || "-"}</b>

                        <small className="help-resolution-meta">
                          {displayDateTime(row.resolvedAt)}
                        </small>

                        <small className="help-solution-text">
                          Solution: {row.solution || "-"}
                        </small>
                      </>
                    ) : (
                      "-"
                    )}
                  </td>

                  {canManage && (
                    <td>
                      <div className="action-buttons">
                        {row.status === "OPEN" && (
                          <button
                            className="light"
                            disabled={saving}
                            onClick={() =>
                              openUpdate(row, "IN_PROGRESS")
                            }
                          >
                            Start
                          </button>
                        )}

                        {row.status !== "RESOLVED" && (
                          <button
                            className="primary small"
                            disabled={saving}
                            onClick={() =>
                              openUpdate(row, "RESOLVED")
                            }
                          >
                            Resolve
                          </button>
                        )}

                        {row.status === "RESOLVED" && (
                          <button
                            className="light"
                            disabled={saving}
                            onClick={() =>
                              openUpdate(row, "OPEN")
                            }
                          >
                            Reopen
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {editingTicket && (
        <div
          className="modal"
          onMouseDown={() => setEditingTicket(null)}
        >
          <div
            className="modal-box help-ticket-modal"
            onMouseDown={event => event.stopPropagation()}
          >
            <button
              className="close"
              type="button"
              onClick={() => setEditingTicket(null)}
            >
              ×
            </button>

            <h2>{editingTicket.ticketNumber}</h2>

            <p>
              <b>{editingTicket.employee?.name}</b>
              {" · "}
              {editingTicket.subject}
            </p>

            <label>Status</label>

            <select
              value={editStatus}
              onChange={event => {
                setEditStatus(event.target.value);

                if (event.target.value !== "RESOLVED") {
                  setSolution("");
                }
              }}
            >
              <option value="OPEN">Open</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESOLVED">Resolved</option>
            </select>

            {editStatus === "RESOLVED" && (
              <>
                <label>Solution</label>

                <textarea
                  rows={5}
                  autoFocus
                  placeholder="Write complete solution / action taken"
                  value={solution}
                  onChange={event => setSolution(event.target.value)}
                />
              </>
            )}

            <div className="help-ticket-modal-actions">
              <button
                className="light"
                type="button"
                onClick={() => setEditingTicket(null)}
              >
                Cancel
              </button>

              <button
                className="primary"
                type="button"
                disabled={
                  saving ||
                  (editStatus === "RESOLVED" && !solution.trim())
                }
                onClick={updateTicket}
              >
                {saving ? "Saving..." : "Update Ticket"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function LeaveRequests({ session, canReview: allowedToReview = false }: { session: User; canReview?: boolean }) {
  const showSubmittedAt = session.role === "ADMIN" || session.role === "HR";
  const canHrReview = session.role === "ADMIN" || (session.role === "HR" && allowedToReview);
  const canManagerReview = session.role === "EMPLOYEE" && Boolean(session.isFloorManager);
  const [managerEmployeeReviewMode, setManagerEmployeeReviewMode] = useState(false);
  const reviewMode = canHrReview || (canManagerReview && managerEmployeeReviewMode);
  const [focusedRequestId, setFocusedRequestId] = useState("");
  const [rows, setRows] = useState<any[]>([]);
  const [reminderSummaries, setReminderSummaries] = useState<Record<string, ReminderSummary>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [minimumLeaveDate, setMinimumLeaveDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [showEmployeeSummary, setShowEmployeeSummary] = useState(false);
  const [form, setForm] = useState({ fromDate: "", toDate: "", fromDayType: "FULL", toDayType: "FULL", reason: "" });
  const [rejecting, setRejecting] = useState<any | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [msg, setMsg] = useState("");

  async function load() {
    setLoading(true);
    try {
      const requestId = new URLSearchParams(window.location.search).get("requestId") || "";
      const data = await api(`/api/leave-requests${requestId ? `?${new URLSearchParams({ requestId })}` : ""}`);
      setRows(data.requests || []);
      setReminderSummaries({});
    } catch (error: any) {
      setMsg(error.message || "Unable to load leave requests.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setFocusedRequestId(new URLSearchParams(window.location.search).get("requestId") || "");
    load();
    const tomorrow = new Date();
    tomorrow.setHours(12, 0, 0, 0);
    tomorrow.setDate(tomorrow.getDate() + 1);
    setMinimumLeaveDate(`${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`);
  }, []);

  useEffect(() => {
    if (!showSubmittedAt || !rows.length) return;
    const controller = new AbortController();
    let running = false;
    async function refreshReminderCounts() {
      if (running || controller.signal.aborted || document.hidden) return;
      running = true;
      try {
        const response = await fetch("/api/leave-reminders/history", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ requestIds: rows.map(row => row.id) }), cache: "no-store", signal: controller.signal });
        const history = await response.json();
        if (!controller.signal.aborted && response.ok && history.ok) setReminderSummaries(history.data.summaries);
      } catch { /* History availability must not interrupt leave requests. */ }
      finally { running = false; }
    }
    void refreshReminderCounts();
    const timer = window.setInterval(refreshReminderCounts, 60000);
    document.addEventListener("visibilitychange", refreshReminderCounts);
    return () => { controller.abort(); window.clearInterval(timer); document.removeEventListener("visibilitychange", refreshReminderCounts); };
  }, [rows, showSubmittedAt]);

  useEffect(() => {
    if (focusedRequestId && canManagerReview && rows.some(row => row.id === focusedRequestId && row.requester?.id !== session.id)) setManagerEmployeeReviewMode(true);
  }, [focusedRequestId, rows, canManagerReview, session.id]);

  function showAllRequests() {
    const url = new URL(window.location.href); url.searchParams.delete("requestId");
    window.history.replaceState(window.history.state, "", url.pathname + url.search);
    setFocusedRequestId(""); setSelectedEmployeeId(""); setStatusFilter("ALL"); void load();
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!form.fromDate || !form.toDate || !form.reason.trim()) {
      setMsg("From date, To date and leave reason are required.");
      return;
    }
    if (minimumLeaveDate && form.fromDate < minimumLeaveDate) {
      setMsg("From date must be after today.");
      return;
    }
    setSaving(true);
    setMsg("");
    try {
      await api("/api/leave-requests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      setForm({ fromDate: "", toDate: "", fromDayType: "FULL", toDayType: "FULL", reason: "" });
      setMsg("Leave request submitted successfully.");
      showToast("Leave request submitted successfully.", "success");
      await load();
    } catch (error: any) {
      setMsg(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function decide(row: any, status: "APPROVED" | "REJECTED", reason = "") {
    if (status === "APPROVED") {
      const confirmed = await requestConfirm("Approve leave request", `Approve ${row.requester.name}'s leave request?`, "Approve");
      if (!confirmed) return;
    }
    setSaving(true);
    setMsg("");
    try {
      const data = await api("/api/leave-requests", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: row.id, status, rejectionReason: reason }) });
      setRejecting(null);
      setRejectionReason("");
      const resultText = status === "APPROVED" ? "approved" : "rejected";
      const addedText = status === "APPROVED" && data.monthlyLeaveAdded?.length ? ` ${data.monthlyLeaveAdded.map((item: any) => `${item.leave} day(s) added in ${item.monthYear}`).join(", ")}.` : "";
      setMsg(`Leave request ${resultText}.${addedText} Notification sent to ${row.requester.name}.`);
      showToast(`Leave request ${resultText}.`, "success");
      await load();
    } catch (error: any) {
      setMsg(error.message);
    } finally {
      setSaving(false);
    }
  }

  function rowCanAct(row: any) {
    if (row.status !== "PENDING") return false;
    const isDesigningHead = String(session.employeeCode || "") === "7222" || String(session.mobile || "") === "9461093869" || String(session.name || "").trim().toLowerCase() === "cheshta malik";
    const isDesigningRequest = String(row.requester?.department || "").trim().toUpperCase() === "DESIGNING";
    if (isDesigningHead && isDesigningRequest && row.managerStatus === "PENDING") return true;
    if (canManagerReview && managerEmployeeReviewMode) return !isDesigningRequest && row.requester?.id !== session.id && row.managerStatus === "PENDING";
    if (canHrReview) return row.managerStatus === "APPROVED" || (Boolean(row.requester?.isFloorManager) && !isDesigningRequest);
    return false;
  }

  function managerStageLabel(row: any) {
    if (canManagerReview && row.requester?.id === session.id) return "Not Required";
    if (row.managerStatus === "APPROVED") return `Approved${row.managerDecidedBy?.name ? ` by ${row.managerDecidedBy.name}` : ""}`;
    if (row.managerStatus === "REJECTED") return `Rejected${row.managerDecidedBy?.name ? ` by ${row.managerDecidedBy.name}` : ""}`;
    return "Pending";
  }

  function displayDate(value: string) {
    if (!value) return "-";
    const date = new Date(value);
    return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(date);
  }

  function submittedAt(value?: string) {
    const date = value ? new Date(value) : null;
    if (!date || Number.isNaN(date.getTime())) return "—";
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
      hour12: true, timeZone: "Asia/Kolkata"
    }).format(date).replace(/\b(am|pm)\b/g, value => value.toUpperCase()) + " IST";
  }

  function requestSubmittedTime(row: any) {
    return <small className="leave-decision-date" style={{ fontSize: 12, color: "#315e79", gridColumn: "1 / -1" }}>
      Requested: <time dateTime={row.createdAt || undefined}>{submittedAt(row.createdAt)}</time>
    </small>;
  }

  function leaveDayCount(fromValue: string, toValue: string, fromDayType = "FULL", toDayType = "FULL") {
    const from = String(fromValue || "").slice(0, 10);
    const to = String(toValue || "").slice(0, 10);
    if (!from || !to) return 0;
    const fromTime = Date.parse(`${from}T00:00:00.000Z`);
    const toTime = Date.parse(`${to}T00:00:00.000Z`);
    if (!Number.isFinite(fromTime) || !Number.isFinite(toTime) || toTime < fromTime) return 0;
    const calendarDays = Math.floor((toTime - fromTime) / 86400000) + 1;
    if (calendarDays === 1) return isHalfDay(fromDayType) ? 0.5 : 1;
    return calendarDays - (isHalfDay(fromDayType) ? 0.5 : 0) - (isHalfDay(toDayType) ? 0.5 : 0);
  }

  const managerTeamRows = canManagerReview ? rows.filter(row => row.requester?.id !== session.id) : rows;
  const ownRows = canManagerReview ? rows.filter(row => row.requester?.id === session.id) : rows;
  const activeRows = canManagerReview ? (managerEmployeeReviewMode ? managerTeamRows : ownRows) : rows;
  const employeeSummary = reviewMode ? Array.from((canManagerReview ? managerTeamRows : rows).reduce((map: Map<string, any>, row: any) => {
    const employeeId = row.requester?.id;
    if (!employeeId) return map;
    const existing = map.get(employeeId) || { employeeId, employee: row.requester, total: 0, pending: 0, approved: 0, rejected: 0, closed: 0, requestedDays: 0, approvedDays: 0 };
    const days = leaveDayCount(row.fromDate, row.toDate, row.fromDayType, row.toDayType);
    existing.total += 1;
    existing.requestedDays += days;
    if (row.status === "PENDING") existing.pending += 1;
    if (row.status === "APPROVED") { existing.approved += 1; existing.approvedDays += days; }
    if (row.status === "REJECTED") existing.rejected += 1;
    if (row.status === "CLOSED") existing.closed += 1;
    map.set(employeeId, existing);
    return map;
  }, new Map<string, any>())).map(([, value]: any) => value) : [];

  const visibleRows = activeRows.filter(row => {
    if (focusedRequestId && row.id !== focusedRequestId) return false;
    if (statusFilter === "OVERDUE" ? !row.overdue : statusFilter !== "ALL" && row.status !== statusFilter) return false;
    if (selectedEmployeeId && row.requester?.id !== selectedEmployeeId) return false;
    return true;
  });
  const formDays = leaveDayCount(form.fromDate, form.toDate, form.fromDayType, form.toDayType);
  const teamPendingCount = managerTeamRows.filter(row => row.status === "PENDING" && row.managerStatus === "PENDING").length;
  const currentSelectedEmployee = selectedEmployeeId ? (canManagerReview ? managerTeamRows : rows).find(row => row.requester?.id === selectedEmployeeId)?.requester : null;

  function switchManagerLeaveView(employeeMode: boolean) {
    setManagerEmployeeReviewMode(employeeMode);
    setSelectedEmployeeId("");
    setStatusFilter("ALL");
    setShowEmployeeSummary(false);
    setMsg("");
  }

  return <section className="panel leave-request-panel">
    <div className="leave-request-title">
      <div><h1>{canManagerReview ? (managerEmployeeReviewMode ? "Employee Leave Requests" : "My Leave Requests") : "Leave Requests"}</h1>{canManagerReview && managerEmployeeReviewMode && <p className="hint">Review and approve/reject leave requests from your team.</p>}</div>
      <div className="manager-leave-title-actions">
        {canManagerReview && <button className={managerEmployeeReviewMode ? "light" : "primary"} type="button" onClick={() => switchManagerLeaveView(!managerEmployeeReviewMode)}>{managerEmployeeReviewMode ? "My Leave Requests" : `Employee Leave Requests${teamPendingCount ? ` (${teamPendingCount})` : ""}`}</button>}
        {reviewMode && !canManagerReview && <span className="leave-pending-count">{rows.filter(row => row.status === "PENDING").length} Pending</span>}
      </div>
    </div>

    {session.role === "EMPLOYEE" && (!canManagerReview || !managerEmployeeReviewMode) && <form className="leave-request-form" onSubmit={submit}>
      <div className="leave-date-block"><label>From Date</label><input type="date" min={minimumLeaveDate || undefined} value={form.fromDate} onChange={event => { const fromDate = event.target.value; const toDate = form.toDate && form.toDate < fromDate ? fromDate : form.toDate; setForm({ ...form, fromDate, toDate, toDayType: toDate && toDate === fromDate ? form.fromDayType : form.toDayType }); }} required /><small>From Day Type</small><select value={form.fromDayType} onChange={event => { const fromDayType = event.target.value; setForm({ ...form, fromDayType, toDayType: form.toDate && form.toDate === form.fromDate ? fromDayType : form.toDayType }); }}><option value="FULL">Full Day</option><option value="HALF_FIRST">First Half (Morning)</option><option value="HALF_SECOND">Second Half (Evening)</option></select></div>
      <div className="leave-date-block"><label>To Date</label><input type="date" min={form.fromDate || minimumLeaveDate || undefined} value={form.toDate} onChange={event => { const toDate = event.target.value; setForm({ ...form, toDate, toDayType: toDate === form.fromDate ? form.fromDayType : form.toDayType }); }} required /><small>To Day Type</small><select value={form.toDate && form.toDate === form.fromDate ? form.fromDayType : form.toDayType} disabled={!form.toDate || form.toDate === form.fromDate} onChange={event => setForm({ ...form, toDayType: event.target.value })}><option value="FULL">Full Day</option><option value="HALF_FIRST">First Half (Morning)</option><option value="HALF_SECOND">Second Half (Evening)</option></select></div>
      <div className="leave-days-preview"><span>Total Leave Days</span><b>{formDays || "-"}</b></div>
      <div className="leave-reason-field"><label>Leave Reason</label><textarea rows={3} placeholder="Enter reason for leave" value={form.reason} onChange={event => setForm({ ...form, reason: event.target.value })} required /></div>
      <div className="leave-request-submit"><button className="primary" disabled={saving}>{saving ? "Submitting..." : "Submit Leave Request"}</button></div>
    </form>}

    <div className="leave-request-toolbar">
      <div className="leave-request-filters">{[["ALL", "All"], ["PENDING", "Pending"], ["APPROVED", "Approved"], ["REJECTED", "Rejected"], ["CLOSED", "Closed"], ...(showSubmittedAt ? [["OVERDUE", "Overdue"]] : [])].map(([value, label]) => <button key={value} type="button" className={statusFilter === value ? "light active" : "light"} onClick={() => setStatusFilter(value)}>{label}</button>)}</div>
      {reviewMode && <button className="primary leave-summary-open-btn" type="button" onClick={() => setShowEmployeeSummary(true)}>Employee Summary</button>}
    </div>

    {focusedRequestId && <div className="selected-leave-employee-bar"><b>Leave Request</b><button className="light" type="button" onClick={showAllRequests}>Show All Requests</button></div>}
    {msg && <div className="msg warn">{msg}</div>}

    {reviewMode && showEmployeeSummary && <div className="modal" onMouseDown={() => setShowEmployeeSummary(false)}><div className="modal-box wide leave-summary-modal" onMouseDown={event => event.stopPropagation()}><button className="close" type="button" onClick={() => setShowEmployeeSummary(false)}>×</button><div className="leave-summary-title"><div><h2>Employee Summary</h2><p className="hint">Employee-wise leave request history and totals.</p></div></div><div className="table-wrap leave-summary-table"><table><thead><tr><th>Employee</th><th>Total Requests</th><th>Pending</th><th>Approved</th><th>Rejected</th><th>Closed</th><th>Requested Days</th><th>Approved Days</th><th>Action</th></tr></thead><tbody>{employeeSummary.length ? employeeSummary.map((item: any) => <tr key={item.employeeId}><td><button type="button" className="leave-employee-name-btn" onClick={() => { setSelectedEmployeeId(item.employeeId); setStatusFilter("ALL"); setShowEmployeeSummary(false); }}><b>{item.employee.name}</b></button><small className="leave-request-person-meta">{item.employee.designation || "Employee"}{item.employee.department ? ` · ${item.employee.department}` : ""}</small></td><td>{item.total}</td><td>{item.pending}</td><td>{item.approved}</td><td>{item.rejected}</td><td>{item.closed}</td><td>{item.requestedDays}</td><td>{item.approvedDays}</td><td><button className="light" type="button" onClick={() => { setSelectedEmployeeId(item.employeeId); setStatusFilter("ALL"); setShowEmployeeSummary(false); }}>View Requests</button></td></tr>) : <tr><td colSpan={9}>No employee leave requests found.</td></tr>}</tbody></table></div></div></div>}

    {reviewMode && selectedEmployeeId && <div className="selected-leave-employee-bar"><b>{currentSelectedEmployee?.name ? `${currentSelectedEmployee.name} - All Leave Requests` : "Selected Employee - All Leave Requests"}</b><button className="light" type="button" onClick={() => setSelectedEmployeeId("")}>Show All Employee Requests</button></div>}

    {canManagerReview && managerEmployeeReviewMode && <div className="manager-team-request-count"><b>Total Team Requests: {managerTeamRows.length}</b><span>Pending Manager Action: {teamPendingCount}</span></div>}

    <div className="table-wrap leave-request-table"><table><thead><tr>{reviewMode && <th>Employee</th>}<th>From</th><th>To</th><th>Days</th><th>Reason</th><th>Status</th><th>Manager / Head Approval</th><th>HR Decision</th>{reviewMode && <th>Action</th>}</tr></thead><tbody>
      {loading && <tr><td colSpan={reviewMode ? 9 : 8}><FourDotsLoader label="Loading leave requests…" /></td></tr>}
      {!loading && visibleRows.length === 0 && <tr><td colSpan={reviewMode ? 9 : 8}>No leave requests found.</td></tr>}
      {!loading && visibleRows.map(row => <tr key={row.id}>
        {reviewMode && <td><button type="button" className="leave-employee-name-btn" onClick={() => { setSelectedEmployeeId(row.requester.id); setStatusFilter("ALL"); }}><b>{row.requester.name}</b></button><small className="leave-request-person-meta">{row.requester.designation || "Employee"}{row.requester.department ? ` · ${row.requester.department}` : ""}</small>{showSubmittedAt && requestSubmittedTime(row)}{showSubmittedAt && <LeaveReminderHistory requestId={row.id} employeeName={row.requester?.name || "Employee"} summary={reminderSummaries[row.id]} onSummary={summary => setReminderSummaries(previous => ({ ...previous, [row.id]: summary }))} />}</td>}
        <td>{displayDate(row.fromDate)}<small className="leave-day-type-label">{leaveDayTypeLabel(row.fromDayType)}</small></td><td>{displayDate(row.toDate)}<small className="leave-day-type-label">{leaveDayTypeLabel(row.toDayType)}</small></td><td><b>{leaveDayCount(row.fromDate, row.toDate, row.fromDayType, row.toDayType)}</b></td><td className="leave-request-reason">{row.reason}{showSubmittedAt && !reviewMode && requestSubmittedTime(row)}{showSubmittedAt && !reviewMode && <LeaveReminderHistory requestId={row.id} employeeName={row.requester?.name || "Employee"} summary={reminderSummaries[row.id]} onSummary={summary => setReminderSummaries(previous => ({ ...previous, [row.id]: summary }))} />}{reviewMode && Number(row.teamConflictCount || 0) > 0 && <small style={{ display: "block", marginTop: 6, color: "#a35b00", fontWeight: 700 }}><b>Team Leave Alert:</b> {row.teamConflictCount} other team member{Number(row.teamConflictCount) === 1 ? "" : "s"} already {Number(row.teamConflictCount) === 1 ? "has" : "have"} overlapping leave.</small>}</td><td><span className={`leave-status ${String(row.status).toLowerCase()}`}>{row.status}</span>{showSubmittedAt && row.managerActionPending && <small className="leave-decision-date" style={{ color: "#a35b00" }}>Manager Action Pending</small>}{showSubmittedAt && row.leaveStartingSoon && <small className="leave-decision-date" style={{ color: "#a52d43" }}>Urgent—Leave Starting Soon</small>}{showSubmittedAt && <LeaveWorkflowDetails row={row} isAdmin={session.role === "ADMIN"} onResolved={() => void load()} />}</td>
        <td><b>{managerStageLabel(row)}</b>{row.managerDecidedAt && !(canManagerReview && row.requester?.id === session.id) && <small className="leave-decision-date">{displayDate(row.managerDecidedAt)}</small>}{row.managerStatus === "REJECTED" && row.managerRejectionReason && <small className="leave-rejection-text">Reason: {row.managerRejectionReason}</small>}</td>
        <td>{row.status === "PENDING" ? <small>{row.managerStatus === "APPROVED" ? "Waiting for HR" : String(row.requester?.department || "").trim().toUpperCase() === "DESIGNING" ? "Waiting for Cheshta Malik" : "Waiting for Manager"}</small> : <><b>{row.decidedBy?.name || "-"}</b><small className="leave-decision-date">{row.decidedAt ? displayDate(row.decidedAt) : "-"}</small>{row.status === "REJECTED" && row.rejectionReason && <small className="leave-rejection-text">Reason: {row.rejectionReason}</small>}{row.status === "CLOSED" && <small className="leave-decision-date">Closed without leave balance change. Reason: {row.closureReason}</small>}</>}</td>
        {reviewMode && <td>{rowCanAct(row) ? <div className="action-buttons"><button className="primary small" disabled={saving} onClick={() => decide(row, "APPROVED")}>Approve</button><button className="danger-btn small" disabled={saving} onClick={() => { setRejecting(row); setRejectionReason(""); }}>Reject</button></div> : row.status !== "PENDING" ? "Completed" : canHrReview && row.managerStatus !== "APPROVED" ? String(row.requester?.department || "").trim().toUpperCase() === "DESIGNING" ? "Waiting for Cheshta Malik" : "Waiting for Manager" : "Pending"}</td>}
      </tr>)}
    </tbody></table></div>

{rejecting && <div className="modal"><div className="modal-box leave-reject-modal"><h2>Reject Leave Request</h2><p><b>{rejecting.requester.name}</b> · {displayDate(rejecting.fromDate)} to {displayDate(rejecting.toDate)} · {leaveDayCount(rejecting.fromDate, rejecting.toDate, rejecting.fromDayType, rejecting.toDayType)} day(s)</p><label>Rejection Reason</label><textarea rows={4} autoFocus placeholder="Enter reason for rejection" value={rejectionReason} onChange={event => setRejectionReason(event.target.value)} /><div className="leave-reject-actions"><button className="light" disabled={saving} onClick={() => { setRejecting(null); setRejectionReason(""); }}>Cancel</button><button className="danger-btn" disabled={saving || !rejectionReason.trim()} onClick={() => decide(rejecting, "REJECTED", rejectionReason)}>{saving ? "Rejecting..." : "Reject & Notify"}</button></div></div></div>}
  </section>;
}

function NotificationBell({ onOpen }: { onOpen: () => void }) {
  const [unread, setUnread] = useState(0);

  async function refresh() {
    try {
      const data = await api("/api/notifications?view=center", undefined, "background");
      setUnread(data.unread || 0);
    } catch {
      setUnread(0);
    }
  }

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 10000);
    return () => clearInterval(timer);
  }, []);

  return <button className="notification-bell" onClick={onOpen} aria-label="Open notification center"><span><DashboardIcon name="bell" /></span>{unread > 0 && <b>{unread > 99 ? "99+" : unread}</b>}</button>;
}

function Notifications({ session, employees, onNavigate }: { session: User; employees: User[]; onNavigate: (section: Section) => void }) {
  const [rows, setRows] = useState<any[]>([]);
  const [mode, setMode] = useState<"center" | "history">("center");
  const [filters, setFilters] = useState({ search: "", type: "All", designation: "All", department: "All", from: "", to: "" });
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);

  const designations = Array.from(new Set(employees.map(e => e.designation).filter(Boolean) as string[])).sort();
  const departments = Array.from(new Set(employees.map(e => e.department).filter(Boolean) as string[])).sort();
  const canViewHistory = session.role === "ADMIN" || session.role === "HR";

  async function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (mode === "center") params.set("view", "center");
    if (filters.search) params.set("search", filters.search);
    if (filters.type !== "All") params.set("type", filters.type);
    if (mode === "history" && filters.designation !== "All") params.set("designation", filters.designation);
    if (mode === "history" && filters.department !== "All") params.set("department", filters.department);
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);
    try {
      const data = await api(`/api/notifications?${params}`);
      setRows(data.notifications);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

 useEffect(() => {
  load();
}, [filters, mode]);

  async function markRead(id?: string) {
    try {
      await api("/api/notifications", { method: "PATCH", body: JSON.stringify(id ? { id } : {}) });
      await load();
    } catch (e: any) {
      setMsg(e.message);
    }
  }

  function targetSectionForNotification(row: any): Section | null {
    const key = String(row?.filterValue || "").trim().toUpperCase();
    if (!key) return null;

    if (key.startsWith("OFFICIAL-DUTY") || key.includes("OFFICIAL_DUTY")) return "officialDuty";
    if (key === "NEW_HELP_TICKET" || key.startsWith("HELP_TICKET_")) return "helpTickets";
    if (key === "EMPLOYEE_REPORT" || key.includes("REPORT_UPLOAD") || key.includes("EMPLOYEE_REPORT")) return "reporting";
    if (key === "UPLOAD_LEAVES" || key === "LEAVE_UPLOAD_FAILED") return "leaves";
    if (key === "NEW_LEAVE_REQUEST" || key.startsWith("LEAVE_")) return "leaveRequests";
    if (key.includes("EMPLOYEE")) return "employees";
    return null;
  }

  async function openNotification(row: any) {
    try {
      if (!row?.readAt) {
        await api("/api/notifications", { method: "PATCH", body: JSON.stringify({ id: row.id }) });
      }
    } catch {
      // Navigation should still work even if marking the notification as read fails.
    }

    const directTarget = employeeNotificationTarget(row?.filterValue);
    if (directTarget && (session.role === "EMPLOYEE" || directTarget.startsWith("/?section=leaveRequests&requestId="))) {
      // Reload the destination so profile/report data cannot remain stale.
      window.location.assign(directTarget);
      return;
    }

    const target = targetSectionForNotification(row);
    if (target) {
      onNavigate(target);
      return;
    }

    if (!row?.readAt) {
      setRows(current => current.map((item: any) => item.id === row.id ? { ...item, readAt: new Date().toISOString() } : item));
    }
  }

  async function clearAll() {
    if (!(await requestConfirm("Clear notifications", "Clear all notifications from your notification center?", "Clear All"))) return;
    try {
      await api("/api/notifications", { method: "DELETE" });
      setRows([]);
      setMsg("Notification center cleared.");
      showToast("Notification center cleared.", "success");
    } catch (e: any) {
      setMsg(e.message);
    }
  }

  return <section className="panel notification-panel"><div className="notification-title-row"><div><h1>{mode === "center" ? "Alerts" : "Notification History"}</h1></div>{canViewHistory && <div className="notification-mode-buttons"><button className={mode === "center" ? "primary" : "light"} onClick={() => setMode("center")}>My Alerts</button><button className={mode === "history" ? "primary" : "light"} onClick={() => setMode("history")}>Sent History</button></div>}</div>
    {mode === "center" && <div className="notification-center-actions"><button className="light" onClick={() => markRead()}>Mark All Read</button><button className="light danger-action" onClick={clearAll}>Clear All</button></div>}
    {msg && <div className="msg warn">{msg}</div>}
    {mode === "center" ? <div className="notification-center-filters"><select aria-label="Alert type" value={filters.type} onChange={e => setFilters({ ...filters, type: e.target.value })}><option>All</option><option>INVITATION</option><option>INFORMATION</option><option>CELEBRATION</option><option>NOTICE</option></select><input placeholder="Search alerts" value={filters.search} onChange={e => setFilters({ ...filters, search: e.target.value })} /></div> : <div className="notification-filters"><select value={filters.type} onChange={e => setFilters({ ...filters, type: e.target.value })}><option>All</option><option>INVITATION</option><option>INFORMATION</option><option>CELEBRATION</option><option>NOTICE</option></select><select value={filters.designation} onChange={e => setFilters({ ...filters, designation: e.target.value })}><option>All</option>{designations.map(d => <option key={d}>{d}</option>)}</select><select value={filters.department} onChange={e => setFilters({ ...filters, department: e.target.value })}><option>All</option>{departments.map(d => <option key={d}>{d}</option>)}</select><input type="date" value={filters.from} onChange={e => setFilters({ ...filters, from: e.target.value })} /><input type="date" value={filters.to} onChange={e => setFilters({ ...filters, to: e.target.value })} /><input placeholder="Search text" value={filters.search} onChange={e => setFilters({ ...filters, search: e.target.value })} /></div>}
    {loading ? <div className="notification-loading"><SkeletonCards count={3} /></div> : rows.length ? rows.map(r => {
      if (mode === "center") {
        const unread = !r.readAt;
        return <button className={unread ? "history notification-item unread" : "history notification-item"} key={r.id} onClick={() => openNotification(r)}><div className="notification-item-head"><b>{r.filterType === "SYSTEM" ? "SYSTEM" : r.type}</b>{unread && <span className="unread-dot">Unread</span>}</div><p>{r.text}</p>{r.attachmentUrl && <a href={r.attachmentUrl} target="_blank" onClick={e => e.stopPropagation()}>Attachment</a>}<small>{new Date(r.createdAt).toLocaleString()} | By {r.createdBy}</small></button>;
      }
      const read = (r.recipients || []).filter((x: any) => x.readAt).length;
      const total = (r.recipients || []).length;
      return <div className="history" key={r.id}><b>{r.filterType === "SYSTEM" ? `SYSTEM | ${r.filterValue || r.type}` : `${r.type} | ${new Date(r.createdAt).toLocaleString()}`}</b><p>{r.text}</p>{r.attachmentUrl && <a href={r.attachmentUrl} target="_blank">Attachment</a>}<small>{`Sent: ${total} | Read: ${read} | Unread: ${total - read}`}</small><NotificationDelivery createdAt={r.createdAt} recipients={r.recipients || []} /></div>;
    }) : <div className="empty-state">No notifications found.</div>}
  </section>;
}

function SkeletonCards({ count = 3 }: { count?: number }) {
  return <FourDotsLoader />;
}

function ToastHost() {
  const [items, setItems] = useState<{ id: number; message: string; kind: ToastKind }[]>([]);
  useEffect(() => {
    function handle(event: Event) {
      const detail = (event as CustomEvent).detail || {};
      const id = Date.now() + Math.random();
      setItems(current => [...current.slice(-3), { id, message: String(detail.message || ""), kind: detail.kind || "info" }]);
      window.setTimeout(() => setItems(current => current.filter(item => item.id !== id)), 3800);
    }
    window.addEventListener("motisons-toast", handle);
    return () => window.removeEventListener("motisons-toast", handle);
  }, []);
  return <div className="toast-stack" aria-live="polite">{items.map(item => <div className={`toast ${item.kind}`} key={item.id}><span>{item.kind === "success" ? "✓" : item.kind === "error" ? "!" : "i"}</span><div><b>{item.kind === "success" ? "Success" : item.kind === "error" ? "Error" : "Information"}</b><p>{item.message}</p></div><button onClick={() => setItems(current => current.filter(x => x.id !== item.id))}>×</button></div>)}</div>;
}

function ConfirmHost() {
  const [request, setRequest] = useState<{ id: number; title: string; message: string; confirmLabel: string } | null>(null);
  useEffect(() => {
    function handle(event: Event) { setRequest((event as CustomEvent).detail); }
    window.addEventListener("motisons-confirm", handle);
    return () => window.removeEventListener("motisons-confirm", handle);
  }, []);
  function respond(value: boolean) {
    if (!request) return;
    confirmResolvers.get(request.id)?.(value);
    confirmResolvers.delete(request.id);
    setRequest(null);
  }
  if (!request) return null;
  return <div className="confirm-backdrop" onMouseDown={() => respond(false)}><div className="confirm-dialog" onMouseDown={e => e.stopPropagation()}><div className="confirm-icon">!</div><h2>{request.title}</h2><p>{request.message}</p><div className="confirm-actions"><button className="light" onClick={() => respond(false)}>Cancel</button><button className="primary confirm-danger" onClick={() => respond(true)}>{request.confirmLabel}</button></div></div></div>;
}

function Chat({ session }: { session: User }) {
  const [users, setUsers] = useState<User[]>([]); const [threads, setThreads] = useState<any[]>([]); const [active, setActive] = useState<any>(null); const [messages, setMessages] = useState<any[]>([]); const [q, setQ] = useState(""); const [text, setText] = useState(""); const [file, setFile] = useState<File | null>(null); const timer = useRef<any>(null); const openedDeepLink = useRef("");
  const contactsLoaded = useRef(false);
  async function bootstrap(background = false) { const d = await api("/api/chat/bootstrap", undefined, background ? "background" : "foreground"); contactsLoaded.current = true; setUsers(d.users.filter((u: User) => u.id !== session.id && String(u.status || "").toUpperCase() !== "INACTIVE")); setThreads(d.threads); }
  useEffect(() => {
    bootstrap(contactsLoaded.current).catch(() => null);
    timer.current = setInterval(() => {
      bootstrap(true).catch(() => null);
      if (active) loadMessages(active.id, true).catch(() => null);
    }, 3000);
    return () => clearInterval(timer.current);
  }, [active?.id]);
  useEffect(() => {
    if (!users.length || active) return;
    const params = new URLSearchParams(window.location.search);
    const employeeId = params.get("employeeId") || "";
    if (!employeeId || openedDeepLink.current === employeeId) return;
    const employee = users.find(user => user.id === employeeId);
    if (!employee) return;
    openedDeepLink.current = employeeId;
    ensureThread(employee).catch(() => null);
    params.delete("employeeId");
    window.history.replaceState({}, "", `${window.location.pathname}?${params.toString()}`);
  }, [users, active]);
  async function ensureThread(u: User) { const d = await api("/api/chat/threads", { method: "POST", body: JSON.stringify({ employeeId: u.id }) }); const t = { id: d.threadId, other: u }; setActive(t); loadMessages(d.threadId); }
  async function loadMessages(id: string, background = false) { const d = await api(`/api/chat/threads/${id}`, undefined, background ? "background" : "foreground"); setMessages(d.messages); }
  async function send() { if (!active || (!text.trim() && !file)) return; const fd = new FormData(); fd.append("threadId", active.id); fd.append("text", text); if (file) fd.append("attachment", file); setText(""); setFile(null); await api("/api/chat/messages", { method: "POST", body: fd }); await loadMessages(active.id); await bootstrap(); }
  async function edit(m: any) { const next = prompt("Edit message", m.text); if (next === null) return; await api(`/api/chat/messages/${m.id}`, { method: "PUT", body: JSON.stringify({ text: next }) }); loadMessages(active.id); }
  const list = users.filter(u => !q || `${u.employeeCode || ""} ${u.name} ${u.mobile}`.toLowerCase().includes(q.toLowerCase()));
  const threadFor = (u: User) => threads.find((t: any) => t.other?.id === u.id);
  const sortedList = [...list].sort((a, b) => {
    const ta = threadFor(a)?.updatedAt ? new Date(threadFor(a).updatedAt).getTime() : 0;
    const tb = threadFor(b)?.updatedAt ? new Date(threadFor(b).updatedAt).getTime() : 0;
    return tb - ta;
  });
  return <section className="panel chat-page"><div className="chat-grid-title"><h1>Chats</h1><span>{sortedList.length} contacts</span></div><div className={active ? "chat-grid chat-active" : "chat-grid"}><aside className="chat-contacts"><div className="chat-search"><span>⌕</span><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search Employee ID, name or mobile" /></div><div className="chat-list">{sortedList.length ? sortedList.map(u => { const t = threadFor(u); return <button key={u.id} className="chat-user" onClick={() => ensureThread(u)}>{avatar(u)}<span><b>{u.name}</b><small>{t?.lastMessage?.text || "No messages yet"}</small></span><div className="chat-user-meta">{Boolean(t?.unread) && <strong className="unread-badge">{t.unread}</strong>}{isOnline(u) && <em>online</em>}</div></button>; }) : <div className="chat-empty">No employee found</div>}</div></aside><div className="chat-box"><div className="chat-head">{active?.other ? <><button className="mobile-chat-back" type="button" aria-label="Back to chats" onClick={() => { setActive(null); setMessages([]); }}>←</button>{avatar(active.other)}<div><b>{active.other.name}</b><span>{isOnline(active.other) ? "online" : "offline"}</span></div></> : <b>Select an employee to start chat</b>}</div><div className="chat-messages">{messages.length ? messages.map(m => <div key={m.id} className={m.senderId === session.id ? "bubble me" : "bubble"}><p>{m.text}</p>{m.attachmentUrl && <a href={m.attachmentUrl} target="_blank">{m.attachmentName || "Attachment"}</a>}<small>{new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} {m.isEdited ? "edited" : ""} {m.senderId === session.id ? "✓✓" : ""} {m.senderId === session.id && Date.now() - new Date(m.createdAt).getTime() < 300000 && <button onClick={() => edit(m)}>Edit</button>}</small></div>) : active && <div className="chat-conversation-empty"><span>✉</span><b>Start your conversation</b></div>}</div><div className="chat-input">
  <label className={file ? "attach-btn has-file" : "attach-btn"} title={file ? file.name : "Attach file"}>
    📎
    <input type="file" onChange={e => setFile(e.target.files?.[0] || null)} />
  </label>
  <input value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.repeat) { e.preventDefault(); send(); } }} placeholder={file ? `Attached: ${file.name}` : "Type message"} />
  <button className="primary" onClick={send}>Send</button>
</div></div></div></section>;
}


export default function DashboardApp() {
  return <>
    <LanguageRuntime />
    <DashboardAppInner />
    <GlobalDataLoader />
  </>;
}
