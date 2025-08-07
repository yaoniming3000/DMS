/*global history */
sap.ui.define(
  [
    "sap/ui/core/mvc/Controller",
  ],
  function (Controller) {
    "use strict";

    return Controller.extend("gosatt.controller.BaseController", {
      /**
       * Convenience method for accessing the router in every controller of the application.
       * @public
       * @returns {sap.ui.core.routing.Router} the router for this component
       */
      getRouter: function () {
        return this.getOwnerComponent().getRouter();
      },

      /**
       * Convenience method for getting the view model by name in every controller of the application.
       * @public
       * @param {string} sName the model name
       * @returns {sap.ui.model.Model} the model instance
       */
      getModel: function (sName) {
        return this.getOwnerComponent().getModel(sName);
      },

      /**
       * Convenience method for setting the view model in every controller of the application.
       * @public
       * @param {sap.ui.model.Model} oModel the model instance
       * @param {string} sName the model name
       * @returns {sap.ui.mvc.View} the view instance
       */
      setModel: function (oModel, sName) {
        return this.getOwnerComponent().setModel(oModel, sName);
      },

      /**
       * Convenience method for getting the resource bundle.
       * @public
       * @returns {sap.ui.model.resource.ResourceModel} the resourceModel of the component
       */
      getResourceBundle: function () {
        return this.getOwnerComponent().getModel("i18n").getResourceBundle();
      },

      /**
       * Methods to return a promise that resolves when DmsConfigSet is loaded.
       * @public
       * @param {string} sEntity input for the entity filter
       * @param {string} sObject input for the object filter
       * @param {string} sPurpose input for the purpose filter
       * @returns {Promise} a promise that resolves when DmsConfigSet is loaded
       */
      getDmsConfigLoaded: function (sEntity, sObject, sPurpose) {
        var oModel = this.getModel("ZDMS");
        var aFilters = [];
        if (sEntity !== null) {
          aFilters.push(
            new sap.ui.model.Filter(
              "Entity",
              sap.ui.model.FilterOperator.EQ,
              sEntity
            )
          );
        }
        if (sObject !== null) {
          aFilters.push(
            new sap.ui.model.Filter(
              "Object",
              sap.ui.model.FilterOperator.EQ,
              sObject
            )
          );
        }
        if (sPurpose !== null) {
          aFilters.push(
            new sap.ui.model.Filter(
              "Purpose",
              sap.ui.model.FilterOperator.EQ,
              sPurpose
            )
          );
        }
        return new Promise(function (resolve, reject) {
          oModel.read("/DmsConfigSet", {
            filters: aFilters,
            success: function (oData) {
              resolve(oData);
            },
            error: function (oError) {
              reject(oError);
            },
          });
        });
      },

      validateComboBox: function (oEvent) {
        var oValidatedComboBox = oEvent.getSource(),
          sSelectedKey = oValidatedComboBox.getSelectedKey(),
          sValue = oValidatedComboBox.getValue();

        if (!sSelectedKey && sValue) {
          oValidatedComboBox.setValueState("Error");
          oValidatedComboBox.setValueStateText("Please enter a valid entry!");
        } else {
          oValidatedComboBox.setValueState("None");
        }
      },
    });
  }
);
