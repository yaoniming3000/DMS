sap.ui.define(["sap/ui/core/format/FileSizeFormat"], function (FileSizeFormat) {
  "use strict";

  return {
    dateFormat: function (value) {
      if (value) {
        var oDateFormat = sap.ui.core.format.DateFormat.getDateTimeInstance({
          pattern: "dd-MMM-yyyy",
          UTC: true,
        });
        return oDateFormat.format(new Date(value));
      } else {
        return "";
      }
    },

    formatFileSize: function (value) {
      return FileSizeFormat.getInstance({
        binaryFilesize: false,
        maxFractionDigits: 1,
        maxIntegerDigits: 3,
      }).format(value);
    },

    // Format UCT timestamp to local format YYYY-MM-DD HH:mm:ss
    formatTimestamp: function (value) {
      if (value) {
        var oDate = new Date(value);
        var oDateFormat = sap.ui.core.format.DateFormat.getDateTimeInstance({
          pattern: "yyyy-MM-dd HH:mm:ss",
          UTC: false,
        });
        return oDateFormat.format(oDate);
      }
      return "";
    },

    // Format number to remove leading zeros
    formatNumber: function (objType, objValue) {
      if (objType === undefined || objType === null) {
        return "";
      } else if (objType === "BKPF") {
        if (objValue && typeof objValue === "string" && objValue.length === 18) {
          var compCode = objValue.substring(0, 4);
          var docId = objValue.substring(4, 14).replace(/^0+/, "");
          var fisclYear = objValue.substring(14, 18);
          return compCode + " " + docId + " " + fisclYear;
        }
        return "";
      } else {
        if (objValue !== undefined && objValue !== null) {
          return objValue.toString().replace(/^0+/, "");
        }
      }
    },
  };
});
