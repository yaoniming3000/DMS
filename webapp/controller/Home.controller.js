sap.ui.define(
  [
    "gosatt/controller/BaseController",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "gosatt/model/formatter",
    "sap/ui/core/Fragment",
    "sap/ui/core/syncStyleClass",
  ],
  function (
    BaseController,
    JSONModel,
    MessageBox,
    MessageToast,
    formatter,
    Fragment,
    syncStyleClass
  ) {
    "use strict";

    return BaseController.extend("gosatt.controller.App", {
      formatter: formatter,

      onInit: function () {
        // Attachment data model
        var oAttModel = new JSONModel({
          objType: "",
          objId: "",
          path: "",
          messageVisible: false,
          messageText: "",
          messageType: "Information",
          AttachmentSet: [],
          currentLocationText:
            this.getResourceBundle().getText("attchLocation"),
          history: [],
          linkText: "",
          maxFileSize: 1, // in MB
          maxFileNameLength: 155,
        });
        this.setModel(oAttModel, "attachment");

        // Attachement  setting model
        var oSlectionModel = new JSONModel({
          objType: "",
          objId: "",
          path: "",          
          objTypeSet: [],
          objId: "",
          pathSet: [],
          objIdSet: [],
          objIdSetBusy: false,
          objTypeValueState: "None",
          objTypeValueStateText: "",
          objIdValueState: "None",
          objIdValueStateText: "",
          pathValueState: "None",
          pathValueStateText: "",
          fileType: "",
        });
        this.setModel(oSlectionModel, "selSetting");

        // Load config data
        this.getDmsConfigLoaded(
          "PORTAL_DROPDOWNS",
          "OBJ_TYPE",
          "OBJ_TYPE"
        ).then(
          function (oData) {
            this.getModel("selSetting").setProperty(
              "/objTypeSet",
              oData.results
            );
          }.bind(this)
        );

        this.getDmsConfigLoaded(
          "SYSTEM_SETTING",
          "UPLOAD_SIZE_LIMIT",
          "UPLOAD_SIZE_LIMIT"
        ).then(
          function (oData) {
            this.getModel("attachment").setProperty(
              "/maxFileSize",
              Number(oData.results[0].Low)
            );
          }.bind(this)
        );        

        //Set atttachmentl location text
        this.oUploadCollection = sap.ui.core.Fragment.byId(
          this.getView().createId("home-attachment"),
          "UploadCollection"
        );
        this.oBreadcrumbs = sap.ui.core.Fragment.byId(
          this.getView().createId("home-attachment"),
          "breadcrumbs"
        );
        this.oUploadCollection.addEventDelegate({
          onAfterRendering: function () {
            var iCount = this.oUploadCollection.getItems().length;
            this.oBreadcrumbs.setCurrentLocationText(
              this._getCurrentLocationText() + " (" + iCount + ")"
            );
          }.bind(this),
        });

        // Set group function
        this.mGroupFunctions = {
          CreatedByTxt: function (oContext) {
            return {
              key: oContext.getProperty("CreatedByTxt"), //'CreatedByTxt' value as property
              text: "Created By",
            };
          },
          MimeType: function (oContext) {
            return {
              key: oContext.getProperty("MimeType"), //'MimeType' value as property
              text: "Mime Type",
            };
          },
          DocType: function (oContext) {
            return {
              key: oContext.getProperty("DocType"), //'DocType' value as property
              text: "Document Type",
            };
          },
        };
      },

      onSearchPress: function () {
        // Get the values from input fields
        var sObjType = this.byId("objTypeComboBox").getSelectedKey();
        var sObjId = this.getModel("selSetting").getProperty("/objId");
        var sPath = this.byId("docTypeComboBox").getSelectedKey();
        // if (sPath !== "") {
        //   var sFileType = this.byId("docTypeComboBox")
        //     .getSelectedItem()
        //     .getBindingContext("selSetting")
        //     .getProperty("HighTxt");
        // }

        // Validate inputs
        var inputValid = true;
        this.getModel("selSetting").setProperty("/objTypeValueState", "None");
        this.getModel("selSetting").setProperty("/objIdValueState", "None");
        this.getModel("selSetting").setProperty("/pathValueState", "None");
        if (!sObjType) {
          this.getModel("selSetting").setProperty(
            "/objTypeValueState",
            "Error"
          );
          this.getModel("selSetting").setProperty(
            "/objTypeValueStateText",
            "Object Type is required"
          );
          inputValid = false;
        }
        if (!sObjId) {
          this.getModel("selSetting").setProperty("/objIdValueState", "Error");
          this.getModel("selSetting").setProperty(
            "/objIdValueStateText",
            "Object ID is required"
          );
          inputValid = false;
        }

        if (inputValid === false) {
          MessageBox.error("Please fill in all required fields.");
          return;
        }

        // Create ODataModel instance for ZDMS_SRV
        var oODataModel = this.getModel("ZDMS");

        // Build filter array
        var aFilters = [
          new sap.ui.model.Filter(
            "ObjType",
            sap.ui.model.FilterOperator.EQ,
            sObjType
          ),
          new sap.ui.model.Filter(
            "ObjKey",
            sap.ui.model.FilterOperator.EQ,
            sObjId
          ),
          new sap.ui.model.Filter(
            "Path",
            sap.ui.model.FilterOperator.EQ,
            sPath
          ),
        ];

        // Read the AttachmentSet from OData service
        this.getModel("appView").setProperty("/busy", true);
        oODataModel.read("/AttachmentSet", {
          filters: aFilters,
          success: function (oData) {
            // Bind data to attachment model
            var oAttModel = this.getModel("attachment");
            oAttModel.setProperty("/AttachmentSet", oData.results || []);
            oAttModel.setProperty("/objType", sObjType);
            oAttModel.setProperty("/objId", sObjId);
            oAttModel.setProperty("/path", sPath);
            // oAttModel.setProperty("/fileType", sFileType);
            // Set message strip text
            oAttModel.setProperty("/messageVisible", true);
            oAttModel.setProperty(
              "/messageText",
              "Showing attachments for business object " +
                sObjType +
                " / " +
                this.formatter.formatNumber(sObjType, sObjId) +
                " / " +
                sPath
            );
            oAttModel.setProperty("/messageType", "Success");
            // Optionally refresh the upload collection
            if (this.oUploadCollection) {
              this.oUploadCollection.getBinding("items").refresh();
            }
            this.getModel("appView").setProperty("/busy", false);
          }.bind(this),
          error: function (data) {
            var oAttModel = this.getModel("attachment");
            oAttModel.setProperty("/AttachmentSet", []);
            oAttModel.setProperty("/objType", "");
            oAttModel.setProperty("/objId", "");
            oAttModel.setProperty("/path", "");
            // oAttModel.setProperty("/fileType", "");
            // Set message strip text
            oAttModel.setProperty("/messageVisible", true);
            oAttModel.setProperty("/messageText", "Failed to load attachments");
            oAttModel.setProperty("/messageType", "Error");
            this.getModel("appView").setProperty("/busy", false);

            var oError = JSON.parse(data.responseText);
            try {
              MessageBox.error(
                oError.error.innererror.errordetails.length > 0
                  ? oError.error.innererror.errordetails[0].message
                  : oError.error.message.value,
                { title: "Error", onClose: null }
              );
            } catch (err) {
              MessageBox.error("Failed to load attachments", {
                title: "Error",
                details: data.responseText,
                onClose: null,
              });
            }
          }.bind(this),
        });
      },

      onBeforeUploadStarts: function (oEvent) {
        var filename = oEvent.getParameter("fileName");
        var oCustomerHeaderSlug = new sap.m.UploadCollectionParameter({
          name: "slug",
          value: filename,
        });

        // upload with the same filename is not allowed
        var oAttData = this.getModel("selSetting").getData();
        var index = -1;
        // index = oAttData.AttachmentSet.findIndex(
        //   (element) => element.FileName === filename
        // );
        // if (index != -1) {
        //   MessageBox.error(
        //     "Attachment with the same filename already exists.",
        //     { title: "Error", onClose: null }
        //   );
        //   return;
        // }

        // document type is required
        if (!oAttData.path) {
          this.getModel("selSetting").setProperty("/pathValueState", "Error");
          this.getModel("selSetting").setProperty(
            "/pathValueStateText",
            "Document type is required"
          );
          MessageBox.error("Please select a document type to upload.", {
            title: "Error",
            onClose: null,
          });
          return;
        } else {
          this.getModel("selSetting").setProperty("/pathValueState", "None");
          this.getModel("selSetting").setProperty("/pathValueStateText", "");
        }

        // check if file extension is allowed
        var sFileType = oAttData.fileType;
        if (sFileType && sFileType !== "") {
          var aAllowedFileTypes = sFileType.split(",");
          var sFileExtension = filename.split(".").pop().toUpperCase();
          if (!aAllowedFileTypes.includes(sFileExtension)) {
            MessageBox.error(
              "File type '" +
                sFileExtension +
                "' is not allowed. Allowed types: " +
                sFileType,
              { title: "Error", onClose: null }
            );
            return;
          }
        }

        oEvent.getParameters().addHeaderParameter(oCustomerHeaderSlug);

        var oModel = this.getModel("ZDMS");

        oModel.refreshSecurityToken();

        var oHeaders = oModel.oHeaders;

        var sToken = oHeaders["x-csrf-token"];

        var oCustomerHeaderToken = new sap.m.UploadCollectionParameter({
          name: "x-csrf-token",

          value: sToken,
        });
        oEvent.getParameters().addHeaderParameter(oCustomerHeaderToken);

        var oCustomerRequestToken = new sap.m.UploadCollectionParameter({
          name: "x-requested-with",
          value: "X",
        });
        oEvent.getParameters().addHeaderParameter(oCustomerRequestToken);

        var oCustomerAcceptToken = new sap.m.UploadCollectionParameter({
          name: "Accept",
          value: "application/json",
        });
        oEvent.getParameters().addHeaderParameter(oCustomerAcceptToken);

        this.getModel("appView").setProperty("/busy", true);
      },

      onUploadComplete: function (oEvent) {
        var status = oEvent.getParameter("mParameters").status;

        if (status === 201) {
          MessageToast.show("File uploaded successfully.");
          this.onSearchPress();
        } else {
          this.getModel("appView").setProperty("/busy", false);
          try {
            var oError = JSON.parse(
              oEvent.getParameter("mParameters").responseRaw
            );
          } catch (error) {
            MessageToast.show("File upload failed.");
            return;
          }
          try {
            MessageBox.error(
              oError.error.innererror.errordetails.length > 0
                ? oError.error.innererror.errordetails[0].message
                : oError.error.message.value,
              { title: "Error", onClose: null }
            );
          } catch (err) {
            MessageBox.error("Failed to upload file", {
              title: "Error",
              details: data.responseText,
              onClose: null,
            });
          }
        }
      },

      onChange: function (oEvent) {
        var oFileUploader = oEvent.getSource();
      },

      onFilenameLengthExceed: function (oEvent) {
        var sMaxFileNameLength =
          this.getModel("attachment").getProperty("/maxFileNameLength");
        MessageBox.error(
          "The file name exceeds the maximum length of " +
            sMaxFileNameLength +
            " characters.",
          {
            title: "Error",
            onClose: null,
          }
        );
      },

      onFileSizeExceed: function (oEvent) {
        var sMaxFileSize = this.getModel("attachment").getProperty(
          "/maxFileSize" // in MB
        );
        MessageBox.error(
          "The file size exceeds the maximum limit of " + sMaxFileSize + " MB.",
          {
            title: "Error",
            onClose: null,
          }
        );
      },

      onViewSettingsPressed: function () {
        var oView = this.getView();

        if (!this._pDialog) {
          this._pDialog = Fragment.load({
            id: oView.getId(),
            name: "gosatt.view.AttachmentSetting",
            controller: this,
          });
        }

        this._pDialog.then(function (oDialog) {
          // toggle compact style
          syncStyleClass("sapUiSizeCompact", oView, oDialog);
          oDialog.open();
        });
      },

      onViewSettingsConfirm: function (oEvent) {
        var oBindingItems = this.oUploadCollection.getBinding("items");
        var mParams = oEvent.getParameters();
        var aSorters = [],
          sPath,
          fnGroup,
          bDescending;

        // clear existing sorters
        oBindingItems.sort(null);

        // apply grouping
        if (mParams.groupItem) {
          sPath = mParams.groupItem.getKey();
          bDescending = mParams.groupDescending;
          fnGroup = this.mGroupFunctions[sPath];
          aSorters.push(new sap.ui.model.Sorter(sPath, bDescending, fnGroup));
        }
        // apply sorting
        if (mParams.sortItem) {
          sPath = mParams.sortItem.getKey();
          bDescending = mParams.sortDescending;
          aSorters.push(new sap.ui.model.Sorter(sPath, bDescending));
        }
        oBindingItems.sort(aSorters);
      },

      getGroupHeader: function (oGroup) {
        return new sap.m.GroupHeaderListItem({
          title: (oGroup.text ? oGroup.text : "Group") + ": " + oGroup.key,
          upperCase: false,
        });
      },

      onFileDeleted: function (oEvent) {
        var oItem = oEvent.getParameter("item"),
          sFileName = oEvent.getParameter("item").getProperty("fileName"),
          oModel = this.getModel("ZDMS"),
          fnSuccess = function () {
            this._refresh();
            MessageToast.show("File '" + sFileName + "' is Deleted");
          }.bind(this),
          fnError = function (data) {
            this.getModel("appView").setProperty("/busy", false);
            var oError = JSON.parse(data.responseText);
            try {
              MessageBox.error(
                oError.error.innererror.errordetails.length > 0
                  ? oError.error.innererror.errordetails[0].message
                  : oError.error.message.value,
                { title: "Error", onClose: null }
              );
            } catch (err) {
              MessageBox.error("Failed to delete file", {
                title: "Error",
                details: data.responseText,
                onClose: null,
              });
            }
          }.bind(this);

        var sKey =
          "/" +
          oModel.createKey(
            "AttachmentSet",
            oItem.getBindingContext("attachment").getObject()
          );

        // Set busy state
        this.getModel("appView").setProperty("/busy", true);
        oModel.remove(sKey, { success: fnSuccess, error: fnError });
      },

      onObjTypeChange: function (oEvent) {
        // Validate object type selection
        this.validateComboBox(oEvent);
        this.getModel("selSetting").setProperty("/objType", oEvent.getSource().getSelectedKey());

        // Clear object ID 
        this.getModel("selSetting").setProperty("/objId", "");

        // Get the selected object type
        var sObjType = oEvent.getSource().getSelectedKey();
        if (!sObjType) {
          this.getModel("selSetting").setProperty("/pathSet", []);
          return; // If no item is selected, exit the function
        }

        // Get document types based on the selected object type
        this.getDmsConfigLoaded("PORTAL_DROPDOWNS", "DOC_TYPE", sObjType).then(
          function (oData) {
            this.getModel("selSetting").setProperty("/pathSet", oData.results);
          }.bind(this)
        );

        // Clear document list
        this._clearList();
      },

      onDocTypeChange: function (oEvent) {
        // Validate document type selection
        this.validateComboBox(oEvent);
        this.getModel("selSetting").setProperty("/path", oEvent.getSource().getSelectedKey());

        // Clear document list
        this._clearList();       
        
        // Set allowed file types     
        var sPath = oEvent.getSource().getSelectedKey();
        if (sPath && sPath !== "") {
          var sFileType = oEvent
            .getSource()
            .getSelectedItem()
            .getBindingContext("selSetting")
            .getProperty("HighTxt");
          this.getModel("selSetting").setProperty("/fileType", sFileType);
        } else {
          this.getModel("selSetting").setProperty("/fileType", "");
        }
      },

      onValueHelpRequest: function () {
        // Check if Object type dropdown is selected
        var sObjType = this.byId("objTypeComboBox").getSelectedKey();
        if (!sObjType) {
          // Popup an error message if no object type is selected
          MessageBox.error("Please select an Object Type first.", {
            title: "Error",
            onClose: null,
          });
          return;
        }

        var oView = this.getView();
        if (sObjType === "BKPF") {
          var sFragmentName = "gosatt.view.AccDocHelpDialog";
        }
        else {
          var sFragmentName = "gosatt.view.ValueHelpDialog";
        }

        if (!this._pValueHelpDialog) {
          this._pValueHelpDialog = Fragment.load({
            id: oView.getId(),
            name: sFragmentName,
            controller: this,
          }).then(function (oValueHelpDialog) {
            oView.addDependent(oValueHelpDialog);
            return oValueHelpDialog;
          });
        }
        this._pValueHelpDialog.then(
          function (oValueHelpDialog) {
            oValueHelpDialog.open();
          }.bind(this)
        );
      },

      onSearch: function (oEvent) {
        var oFilter = [];
        // Add object type filter
        var sObjType = this.byId("objTypeComboBox").getSelectedKey();
        var oFilterObjType = new sap.ui.model.Filter(
          "ObjType",
          sap.ui.model.FilterOperator.EQ,
          sObjType
        );
        oFilter.push(oFilterObjType);

        var sValue = oEvent.getParameter("value");
        if (sValue) {
          var oFilterId = new sap.ui.model.Filter(
            "ObjKey",
            sap.ui.model.FilterOperator.EQ,
            sValue
          );
          oFilter.push(oFilterId);
        }

        // Set busy state to select dialog
        this.getModel("selSetting").setProperty("/objIdSetBusy", true);
        // Call the OData model to fetch the filtered data
        this.getModel("ZDMS").read("/ShObjIdSet", {
          filters: [oFilter],
          success: function (oData) {
            var oModel = this.getModel("selSetting");
            oModel.setProperty("/objIdSetBusy", false);
            oModel.setProperty("/objIdSet", oData.results || []);
          }.bind(this),
          error: function (data) {
            this.getModel("selSetting").setProperty("/objIdSetBusy", false);
            // Show error message
            var oError = JSON.parse(data.responseText);
            try {
              MessageBox.error(
                oError.error.innererror.errordetails.length > 0
                  ? oError.error.innererror.errordetails[0].message
                  : oError.error.message.value,
                { title: "Error", onClose: null }
              );
            } catch (err) {
              MessageBox.error("Unable to select business object.", {
                title: "Error",
                details: data.responseText,
                onClose: null,
              });
            }            
          }.bind(this),
        });
      },

      onSearchAccDoc: function (oEvent) {
        var sCompCode = this.getView().byId("compCodeInput").getValue();
        var sFiscalYear = this.getView().byId("fiscalYearInput").getValue();
        var sDocNumber = this.getView().byId("docNumberInput").getValue();
        var sObjType = this.byId("objTypeComboBox").getSelectedKey();

        var aFilters = [];
        var oFilterObjType = new sap.ui.model.Filter(
          "ObjType",
          sap.ui.model.FilterOperator.EQ,
          sObjType
        );
        aFilters.push(oFilterObjType);

        var oFilterCompCode = new sap.ui.model.Filter(
          "CompCode",  
          sap.ui.model.FilterOperator.EQ,
          sCompCode
        );
        aFilters.push(oFilterCompCode);

        var oFilterFiscalYear = new sap.ui.model.Filter(
          "FiscalYear",
          sap.ui.model.FilterOperator.EQ,
          sFiscalYear
        );
        aFilters.push(oFilterFiscalYear);

        var oFilterDocNumber = new sap.ui.model.Filter(
          "ObjKey",
          sap.ui.model.FilterOperator.EQ,
          sDocNumber
        );
        aFilters.push(oFilterDocNumber);

        // Set busy state to select dialog
        this.getModel("selSetting").setProperty("/objIdSetBusy", true);
        // Call the OData model to fetch the filtered data
        this.getModel("ZDMS").read("/ShObjIdSet", {
          filters: [aFilters],
          success: function (oData) {
            var oModel = this.getModel("selSetting");
            oModel.setProperty("/objIdSetBusy", false);
            oModel.setProperty("/objIdSet", oData.results || []);
          }.bind(this),
          error: function (data) {
            this.getModel("selSetting").setProperty("/objIdSetBusy", false);

            // Show error message
            var oError = JSON.parse(data.responseText);
            try {
              MessageBox.error(
                oError.error.innererror.errordetails.length > 0
                  ? oError.error.innererror.errordetails[0].message
                  : oError.error.message.value,
                { title: "Error", onClose: null }
              );
            } catch (err) {
              MessageBox.error("Unable to select business object.", {
                title: "Error",
                details: data.responseText,
                onClose: null,
              });
            }               
          }.bind(this),
        });

      },

      onValueHelpDialogClose: function (oEvent) {
        var oSelectedItem = oEvent.getParameter("selectedItem");
        if (oSelectedItem) {
          // Set the selected value to the Object ID input field
          this.getModel("selSetting").setProperty("/objId", oSelectedItem.getBindingContext("selSetting").getObject().ObjKey);
        } else {
          // Clear the Object ID input field if no item is selected
          this.getModel("selSetting").setProperty("/objId", "");
        }

        this.getModel("selSetting").setProperty("/objIdSet", []);

        // Destroy the dialog
        oEvent.getSource().destroy();
        this._pValueHelpDialog = null;

        // Clear document list
        this._clearList();        
      },

      onAccDocSelect: function (oEvent) {
        var sObjKey = oEvent.getSource().getBindingContext("selSetting").getObject().ObjKey;
        this.getModel("selSetting").setProperty("/objId", sObjKey);

        this._destroyDialog(); 
      },

      onAccDocF4Close: function (oEvent) {
        this.getModel("selSetting").setProperty("/objId", "");

        this._destroyDialog();           
      },

      /**
       * internal methods
       */

      _getCurrentLocationText: function () {
        // Remove the previously added number of items from the currentLocationText in order to not show the number twice after rendering.
        var sText = this.oBreadcrumbs
          .getCurrentLocationText()
          .replace(/\s\([0-9]*\)/, "");
        return sText;
      },

      _refresh: function () {
        // Refresh the upload collection items
        var oAttModel = this.getModel("attachment");

        // Create ODataModel instance for ZDMS_SRV
        var oODataModel = this.getModel("ZDMS");

        // Build filter array
        var aFilters = [
          new sap.ui.model.Filter(
            "ObjType",
            sap.ui.model.FilterOperator.EQ,
            oAttModel.getProperty("/objType")
          ),
          new sap.ui.model.Filter(
            "ObjKey",
            sap.ui.model.FilterOperator.EQ,
            oAttModel.getProperty("/objId")
          ),
          new sap.ui.model.Filter(
            "Path",
            sap.ui.model.FilterOperator.EQ,
            oAttModel.getProperty("/path")
          ),
        ];

        // Read the AttachmentSet from OData service
        this.getModel("appView").setProperty("/busy", true);
        oODataModel.read("/AttachmentSet", {
          filters: aFilters,
          success: function (oData) {
            // Bind data to attachment model
            oAttModel.setProperty("/AttachmentSet", oData.results || []);

            // Bind data to input fields
            this.byId("objTypeComboBox").setSelectedKey(
              oAttModel.getProperty("/objType")
            );
            this.getModel("selSetting").setProperty(
              "/objId",
              oAttModel.getProperty("/objId")
            );
            this.byId("docTypeComboBox").setSelectedKey(
              oAttModel.getProperty("/path")
            );
            // Clear value states
            this.getModel("selSetting").setProperty(
              "/objTypeValueState",
              "None"
            );
            this.getModel("selSetting").setProperty("/objIdValueState", "None");
            this.getModel("selSetting").setProperty("/pathValueState", "None");

            // Optionally refresh the upload collection
            if (this.oUploadCollection) {
              this.oUploadCollection.getBinding("items").refresh();
            }

            // Set message strip text
            oAttModel.setProperty("/messageVisible", true);
            oAttModel.setProperty(
              "/messageText",
              "Showing attachments for business object " +
                oAttModel.getProperty("/objType") +
                " / " +
                oAttModel.getProperty("/objId") +
                " / " +
                oAttModel.getProperty("/path")
            );
            oAttModel.setProperty("/messageType", "Success");
            this.getModel("appView").setProperty("/busy", false);
          }.bind(this),
          error: function (data) {
            this.getModel("appView").setProperty("/busy", false);
            var oAttModel = this.getModel("attachment");
            oAttModel.setProperty("/AttachmentSet", []);
            oAttModel.setProperty("/objType", "");
            oAttModel.setProperty("/objId", "");
            oAttModel.setProperty("/path", "");
            // Set message strip text
            oAttModel.setProperty("/messageVisible", true);
            oAttModel.setProperty("/messageText", "Failed to load attachments");
            oAttModel.setProperty("/messageType", "Error");
            var oError = JSON.parse(data.responseText);
            try {
              MessageBox.error(
                oError.error.innererror.errordetails.length > 0
                  ? oError.error.innererror.errordetails[0].message
                  : oError.error.message.value,
                { title: "Error", onClose: null }
              );
            } catch (err) {
              MessageBox.error("Failed to load attachments", {
                title: "Error",
                details: data.responseText,
                onClose: null,
              });
            }
          }.bind(this),
        });
      },

      _clearList: function () {
        var oAttModel = this.getModel("attachment");
        oAttModel.setProperty("/AttachmentSet", []);
        oAttModel.setProperty("/objType", "");
        oAttModel.setProperty("/objId", "");
        oAttModel.setProperty("/path", "");
        // Set message strip text
        oAttModel.setProperty("/messageVisible", false);
        oAttModel.setProperty("/messageText", "");
        oAttModel.setProperty("/messageType", "Information");
      },

      _destroyDialog: function () {
        // Close the dialog
        this._pValueHelpDialog.then(
          function (oValueHelpDialog) {
            oValueHelpDialog.close();
            oValueHelpDialog.destroy();
            this._pValueHelpDialog = null;
          }.bind(this)
        );

        this.getModel("selSetting").setProperty("/objIdSet", []);
        // Clear document list
        this._clearList();          
      },

    });
  }
);
