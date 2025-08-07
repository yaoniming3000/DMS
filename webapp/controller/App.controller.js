sap.ui.define(
  [
    "gosatt/controller/BaseController",
    "gosatt/model/models",
    "sap/ui/model/json/JSONModel",
  ],
  function (BaseController, models, JSONModel) {
    "use strict";

    return BaseController.extend("gosatt.controller.App", {
      onInit: function () {
        // Set basic view model
        var oViewModel,
          fnSetAppNotBusy,
          iOriginalBusyDelay = this.getView().getBusyIndicatorDelay();

        oViewModel = new JSONModel({
          busy: true,
          delay: 0,
        });
        this.setModel(oViewModel, "appView");

        fnSetAppNotBusy = function () {
          oViewModel.setProperty("/busy", false);
          oViewModel.setProperty("/delay", iOriginalBusyDelay);
        };

        // Disable busy indication when the metadata is loaded and in case of errors
        this.getOwnerComponent()
          .getModel("ZDMS")
          .metadataLoaded()
          .then(fnSetAppNotBusy);
        this.getOwnerComponent()
          .getModel("ZDMS")
          .attachMetadataFailed(fnSetAppNotBusy);

        // Apply content density mode to root view
        this.getView().addStyleClass(
          this.getOwnerComponent().getContentDensityClass()
        );      
      },  
    });
  }
);
